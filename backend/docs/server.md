# Server

`@ampatspell/tiny/server` sets up the server side and gives remote functions what they need.

## SvelteKit's hooks

`getTiny()` resolves to the app's only server side,
`{ handle, handleError, database, files, users, auth, events, jobs, startJob }`: the first call opens the database and
runs pending migrations. An app without its own `src/hooks.server.ts` gets one from the plugin. An app with its own
calls it there:

```ts
// src/hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';
import { getTiny } from '@ampatspell/tiny/server';

const tiny = await getTiny();

export const handle = sequence(tiny.handle, myHandle);
export const handleError = tiny.handleError;
```

- `handle` puts the `database`, `files`, `users`, `auth`, `events` and `jobs` services on `event.locals`.
- `handleError` logs unknown errors, with their stack, and remote functions' invalid arguments, with the request that
  failed, and gives them to the app's [`onError`](modules.md#errors-module). It doesn't log `error()`s or 404s, and leaves the
  client SvelteKit's defaults.

Every call to `getTiny()` resolves to the same services, so server code outside a request can use
`const { database } = await getTiny()`.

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
| `getJobs()`                                            | The [jobs](jobs.md) that were started                           |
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

What takes longer than a request should, such as sending an email to each subscriber, is a [background job](jobs.md),
defined by name in `src/tiny/jobs.ts`. A remote function starts it, and responds:

```ts
import { command } from '$app/server';
import { assertRole, startJob } from '@ampatspell/tiny/server';
import * as v from 'valibot';

export const sendPost = command(v.string(), async (id) => {
  await assertRole('admin');
  await startJob({ name: 'sendPost', props: { id } });
});
```

A promise that's left to run instead is cut off as the app shuts down, and its rejection, which nothing handles, ends
the server.
