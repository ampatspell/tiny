# Server

`@ampatspell/tiny/server` sets up the server side and gives remote functions what they need.

## SvelteKit's hooks

`createTiny()` opens the database once, runs pending migrations, and resolves to
`{ handle, handleError, database, files, users, auth, events, startJob }`. An app without its own
`src/hooks.server.ts` gets one from the plugin. An app with its own calls it there:

```ts
// src/hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';
import { createTiny } from '@ampatspell/tiny/server';

const tiny = await createTiny();

export const handle = sequence(tiny.handle, myHandle);
export const handleError = tiny.handleError;
```

- `handle` puts the `database`, `files`, `users`, `auth` and `events` services on `event.locals`.
- `handleError` logs unknown errors, with their stack, and remote functions' invalid arguments, with the request that
  failed, and gives them to the app's [`onError`](modules.md#errors-module). It doesn't log `error()`s or 404s, and leaves the
  client SvelteKit's defaults.

Every call to `createTiny()` resolves to the same services, so server code outside a request can use
`const { database } = await createTiny()`.

The browser's side, `src/hooks.client.ts`, is under [Errors module](modules.md#errors-module).

## In remote functions

In a remote function, a `load` or a `+server.ts` handler:

| Function                                               | What it gives                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------- |
| `getDatabase()`                                        | The database (Kysely), typed with the app's tables              |
| `getFiles()`                                           | The files service: `files.attach(rows, 'fileId')`, …            |
| `getUsers()`                                           | The users service                                               |
| `getAuth()`                                            | The auth service                                                |
| `getEvents()`                                          | The events service: `events.send(userId, type, data)`           |
| `assertUser()`, `assertRole(...roles)`, `assertId(id)` | The signed-in user, or an error                                 |
| `assertNewId(table, id)`                               | An error if the table has the id: see [Resources](resources.md) |

```ts
import { query } from '$app/server';
import { assertRole, getDatabase } from '@ampatspell/tiny/server';

export const getGalleries = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('galleries').selectAll().execute();
});
```

`assertRole('admin', 'editor')` takes any of the roles it's given, and only those: name `admin` too, for admins.
`assertUser()` takes anyone signed in, `visitor`s too, and anyone can sign up as one, unless `roles.ts` has
[`signUp: false`](access.md#signing-in-and-up): what's for some of them takes `assertRole`.

The database's columns are camelCase here, `galleryId`, and snake_case in migrations, `gallery_id` (see
[Database](https://github.com/ampatspell/tiny/blob/main/server/README.md#database)).

Queries are [logged](https://github.com/ampatspell/tiny/blob/main/vite/README.md#logging) with their values. Give a token,
a key or anything else that shouldn't be in the logs as `secret(value, label)`, which is logged as its label, `<token>`
here:

```ts
import { getDatabase, secret } from '@ampatspell/tiny/server';

await getDatabase()
  .updateTable('connections')
  .set({ token: secret(token, 'token') })
  .where('id', '=', id)
  .execute();
```

A remote function is a public endpoint: anyone can call it, whatever page it's used on, so each starts with an assert,
awaited. One that isn't awaited stops no one, and its rejection, which nothing handles, ends the server. Tiny
checks neither.

## Work that outlives a request

What takes longer than a request should, such as sending an email to each subscriber, a command starts with
`startJob()`, without waiting for it. `getDatabase()` and the others need a request, so the job is given the services:
`{ signal, database, files, users, auth, events }`.

```ts
// src/tiny/resources/posts/sending.ts
import '$app/server';
import { setTimeout } from 'node:timers/promises';
import { sendEmail, startJob, type JobServices } from '@ampatspell/tiny/server';

type Post = { id: string; title: string };

const sending = new Set<string>();

/** Whether a post is being sent now. */
export const isSending = (id: string) => sending.has(id);

const send = async ({ signal, database, events }: JobServices, post: Post) => {
  const { db } = database;
  const deliveries = await db
    .selectFrom('postDeliveries')
    .select(['id', 'email'])
    .where('postId', '=', post.id)
    .where('isSent', '=', 0)
    .execute();

  const setSent = async (id: string, isSent: 0 | 1) => {
    await db.updateTable('postDeliveries').set({ isSent }).where('id', '=', id).execute();
  };

  for (const { id, email } of deliveries) {
    // Before it's sent: if the app stops in between, one email is lost, rather than sent twice
    await setSent(id, 1);
    try {
      await sendEmail({ name: 'post', props: { title: post.title }, to: email });
    } catch (error) {
      await setSent(id, 0);
      throw error;
    }
    events.sendToRole('admin', 'post-delivery', { id: post.id });
    // Rejects at once when the app shuts down, which ends the job
    await setTimeout(150, undefined, { signal });
  }
};

/** Starts sending a post to those it wasn't sent to yet. */
export const startSending = (post: Post) => {
  sending.add(post.id);
  startJob({
    job: async (services) => {
      try {
        await send(services, post);
      } finally {
        sending.delete(post.id);
      }
    },
    error: { message: "Couldn't send a post", context: { postId: post.id } },
  });
};
```

```ts
// In posts.remote.ts
export const sendPost = command(v.string(), async (id) => {
  await assertRole('admin');
  const post = await getPostRow(id);
  // Nothing is awaited between this and starting it, so it can't be started twice
  if (isSending(id)) {
    error(409, 'Not sent', { reason: "It's already being sent" });
  }
  startSending(post);
});
```

- When the app is asked to [shut down](running.md#shutting-down), `signal` aborts, and the database is closed only once the job
  has ended. Hand `signal` to what takes one, as `setTimeout` above, or check `signal.aborted` between steps, and return.
  A job that doesn't holds up shutting down until it ends, or until Docker kills the app, 10 seconds after asking by
  default.
- Keep how far it is in a table, not in memory, so that starting it again goes on from there. Nothing starts it again by
  itself. Once the app is shutting down, a job isn't started.
- What it throws is reported with `error`'s `message` and `context`, as [`captureError`](modules.md#errors-module) does, unless
  `signal` has aborted by then: a job stopped part way hasn't failed.
- The command has responded by then, so a query it refreshes shows only the start. Send an [event](events.md) as it goes,
  for the page to refresh the query with `useEvent()`.
