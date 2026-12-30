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
| `getJobs()`                                            | The [jobs](#work-that-outlives-a-request) that were started     |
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

What takes longer than a request should, such as sending an email to each subscriber, is a background job, defined by
name in `src/tiny/jobs.ts`. `getDatabase()` and the others need a request, so a job is given the services:
`{ database, files, users, auth, events }`, a `signal`, `report()` and [`steps`](#steps).

```ts
// src/tiny/jobs.ts
import { setTimeout } from 'node:timers/promises';
import { defineJobs, job, tiny } from '@ampatspell/tiny/jobs';
import { sendEmail } from '@ampatspell/tiny/server';
import * as v from 'valibot';

export default defineJobs(() => ({
  ...tiny(),
  sendPost: job({
    // Its props, kept as JSON
    schema: v.object({ id: v.string() }),
    // Goes on as the app starts, if a deploy cuts it short
    isResumed: true,
    // What a failure is reported with
    context: ({ id }) => ({ postId: id }),
    run: async ({ signal, report, database: { db }, events }, { id }) => {
      const post = await db.selectFrom('posts').select('title').where('id', '=', id).executeTakeFirstOrThrow();
      const deliveries = await db
        .selectFrom('postDeliveries')
        .select(['id', 'email'])
        .where('postId', '=', id)
        .where('isSent', '=', 0)
        .execute();

      const setSent = async (deliveryId: string, isSent: 0 | 1) => {
        await db.updateTable('postDeliveries').set({ isSent }).where('id', '=', deliveryId).execute();
      };

      for (const [index, delivery] of deliveries.entries()) {
        // Before it's sent: if the app stops in between, one email is lost, rather than sent twice
        await setSent(delivery.id, 1);
        try {
          await sendEmail({ name: 'post', props: { title: post.title }, to: delivery.email });
        } catch (error) {
          await setSent(delivery.id, 0);
          throw error;
        }
        report({ sent: index + 1, total: deliveries.length });
        events.sendToRole('admin', 'post-delivery', { id });
        // Rejects at once when the job is to stop, which ends it
        await setTimeout(150, undefined, { signal });
      }
    },
  }),
}));
```

A command starts it with `startJob()`, which resolves once it has started, not once it has ended:

```ts
// In posts.remote.ts
export const sendPost = command(v.string(), async (id) => {
  await assertRole('admin');
  const { status } = await startJob({ name: 'sendPost', props: { id } });
  if (status === 'running') {
    error(409, 'Not sent', { reason: "It's already being sent" });
  }
});
```

- A job with the same name and the same props is the same job, and runs once at a time. So props say what it's about,
  such as a post's `id`, not what it works on.
- `status` is `started`, `scheduled` with an `at`, `running` if it was running already, or `stopping` if the app is
  shutting down, which doesn't start it: with `isResumed`, it runs once the app is back.
- To run it later, give `at`, a `Date`: `startJob({ name, props, at })`. It's `scheduled` until then, over restarts too,
  and in dev too. If the app is down at the time, it runs once that's back, and at once if the time has passed. Starting
  it again replaces the time, or runs it now without one, and deleting it keeps it from running. What it loads by its
  props is as it is by then. Cancelling it keeps it from running too, but leaves it in the list.
- In a transaction, give that to `startJob()` as `tx`, or it never ends: `startJob({ name, props, tx })`. The job then
  starts once the transaction is committed, and doesn't if it's rolled back.
- When the app is asked to [shut down](running.md#shutting-down), the job is cancelled or its `timeout`, such as
  `{ minutes: 5 }` or `{ hours: 1 }`, is up, `signal` aborts. The database is closed only once the job has ended. Hand
  `signal` to what takes one, as `setTimeout` above, or check `signal.aborted` between steps, and return. A job that
  doesn't holds up shutting down until it ends, or until Docker kills the app, 10 seconds after asking by default.
- Keep how far it is in [steps](#steps), or in a table as above, not in memory, so that starting it again goes on from
  there. Nothing starts it again by itself, unless it has `isResumed` or a `retry`.
- With `isResumed: true`, one that's cut short as the app stops or crashes is `waiting`, and goes on by itself as the
  app starts again, in dev too. So does one that's started while the app is shutting down. It runs from its beginning,
  but for the [steps](#steps) that are done, so that has to be safe, as above, where it only selects what isn't sent
  yet. Without it, it's `stopped`. If the app crashes three times in a row while it runs, it has failed.
- With `retry: { hours: 1 }`, or `{ minutes: 5 }`, one that failed runs again by itself that long after, but for the
  [steps](#steps) that are done, until it's done or cancelled. So that has to be safe, as it is above, where each email
  that's sent is marked. If it's cut short as it's tried again, it's tried again after that too. One that failed before
  it had its `retry` isn't.
- A job can start another one with `startJob()`. The jobs service isn't among those it's given, and `getJobs()`, below,
  needs a request: in a job, it's `(await getTiny()).jobs`.
- What it throws is reported with what its `context` gives, as [`captureError`](modules.md#errors-module) does: once,
  until it has worked again. One that's stopped part way as the app shuts down, or cancelled, hasn't failed.
- The command has responded by then, so a query it refreshes shows only the start. Admins are sent `job-did-change` as it
  goes, for the page to refresh the query with `useEvent()`. For others, send an [event](events.md) of the app's own.

A job without props can run by itself, by its `every`:

```ts
export default defineJobs(() => ({
  ...tiny(),
  sendDigest: job({
    every: { day: '07:00' },
    run: async ({ signal, database }) => { … },
  }),
}));
```

| `every`                                     | When it runs                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `{ hours: 24 }` or `{ minutes: 15 }`        | That long after its last run started; the first time at once, as the app starts    |
| `{ day: '07:00' }` or `{ monday: '07:00' }` | At that time, each day or on that weekday; not as it's deployed, but the next time |
| `'start'`                                   | Once each time the app starts                                                      |

- A time of day is in the app's time zone, set with
  [`tiny({ timezone })`](https://github.com/ampatspell/tiny/blob/main/vite/README.md#time-zone). Without it, that's the
  local one of where the app runs, usually UTC in Docker.
- As the app starts in production, it logs when each of them runs, a time of day with its time zone:
  `sendDigest runs each day at 07:00, Europe/Riga, next at 2026-12-31 07:00:00`.
- In dev, only a job with `'start'` runs by itself, so that a digest can't go to real people from a copy of production's
  data. Another is started with `startJob({ name: 'sendDigest' })` or in the admin.
- Its runs never overlap: one that's due while the last still runs starts once that has ended. If the app was down at
  the time, it runs once as the app starts, however many times it missed.
- It can be started by hand between its runs, but not with an `at`.
- One that failed, or was stopped or cancelled, runs again when it's next due. But if the app crashed three times in a
  row while it ran, it runs only once it's started by hand.
- Cancelling it between its runs, by `getJobs().cancel(id)` or in the admin, skips the next one, and only that: neither
  a restart nor starting it by hand brings it back. `skippedAt` says which it is, until that has passed.
- Once a backup is [restored](https://github.com/ampatspell/tiny/blob/main/server/README.md#restoring), one at a time of
  day runs at the next such time, and one with an interval at once, if it's due. Jobs without an `every` that hadn't
  ended in the backup only run again if they're started by hand.
- With a `retry` too, one that failed runs at whichever comes first: a weekly one likely needs that. In dev, it isn't
  tried again by itself.
- With `isResumed`, one that was cut short first ends that run. One that came due meanwhile runs once that has ended.

`tiny()` gives tiny's own jobs, which do what nothing else does:

| Job          | What it does                                                                       | `every`                          |
| ------------ | ---------------------------------------------------------------------------------- | -------------------------------- |
| `backup`     | Backs the app up to S3, if a bucket is set, and deletes old backups                | `{ hours: 24 }`                  |
| `tidy`       | Deletes unused files, jobs done a week ago, and what backups and restores leave    | `{ hours: 1 }`, `'start'` in dev |
| `thumbnails` | Makes the images' missing thumbnails, and deletes those that are no longer defined | `'start'`                        |

An app without a `jobs.ts` has them all. One with it has to add them, `...tiny()`, or it isn't backed up: the log says
as the app starts which are missing, and in production, no `backup` with a bucket set is reported to
[`onError`](modules.md#errors-module). Each takes another `every`, or `false`, which leaves it out on purpose:
`tiny({ tidy: { every: { day: '03:00' } }, thumbnails: false })`. `backup` takes `keepDays` too, how long a backup is
kept, 30 days without it. Without [the bucket's
variables](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings), it doesn't run by itself. In dev
it's only started by hand, in the admin, or by `npx tiny backup`.

### Steps

A job that shouldn't do again what it has done already can do it in named steps. Tiny remembers each that's done, and
skips it as the job runs again after it failed or was cut short:

```ts
sendInvites: job({
  schema: v.object({ emails: v.array(v.string()) }),
  isResumed: true,
  run: async ({ steps }, { emails }) => {
    const { url } = await steps.run({ name: 'export', run: () => exportList() });

    await steps.forEach({
      name: 'invite',
      items: emails,
      // What an item is known by, so the list can be another the next time
      key: (email) => email,
      // Milliseconds between two items
      pause: 150,
      afterCrash: 'skip',
      run: (email) => sendEmail({ name: 'invite', props: { url }, to: email }),
    });

    await steps.run({ name: 'notify', run: () => notifyAdmins() });
  },
}),
```

Stopped after 12 of 50 emails, it goes on as the app starts again: with the same `url`, it sends the other 38, then runs
`notify`.

- `run()` resolves to what its step gives, which is kept as JSON, so not a `Date`. What an item gives isn't kept.
- What a `run()` throws ends the job, unless the job catches it. `forEach()` goes on with the other items, and throws at
  the end, `2 of 50 failed: …`. The next time runs those two.
- Two items with the same `key` are one, so an address that's in the list twice gets one email. A `forEach()` whose
  items are all done is skipped whole: it doesn't look for new ones.
- A name is used once in a run: a second time throws. In a loop, use `forEach()`, or put a number in the name.
- A step whose name changes runs again. If it gives something else than it did, change its name: what's kept isn't
  checked.
- Once `signal` aborts, no step or item begins, and the `pause` ends. The one that's running can end, and is then done.
- Don't call them in a transaction, which they wait for: neither would end.
- A job that's `done` forgets its steps when it's started again, and does it all anew. So does each run by its `every`,
  however the last one ended: today's digest goes to those who got yesterday's too. A `retry`, `isResumed`, or starting
  one that failed, was stopped or was cancelled, goes on from its steps, and keeps its report until it gives another:
  it `isContinued` then.
- To do again what's done already, `getJobs().start(id, { isStartingOver: true })` forgets them first.

If the app is killed as a step runs, nothing says whether it was done: an email may have been sent or not. `afterCrash`
says what to do with it the next time:

| `afterCrash` | The step                            | For                                                               |
| ------------ | ----------------------------------- | ----------------------------------------------------------------- |
| `'rerun'`    | Runs again. It's so without one     | Most work, which can be done twice                                |
| `'skip'`     | Is left as `unknown`, and is logged | What's worse twice than not at all: an email, or charging someone |

In a `forEach()`, that's the one item that was running. A `run()` that's skipped so resolves to `undefined`. It isn't
"exactly once": one that throws runs again with `'skip'` too, so an email that was accepted, but whose answer timed out,
is sent twice.

### Finding jobs

`getJobs()` gives the jobs that were started, and those with an interval or a time of day, in a request:

```ts
const job = await getJobs().find({ name: 'sendPost', props: { id } });
// `running`, `cancelling`, `cancelled`, `waiting`, `stopped`, `done` or `failed`
// `scheduled` until its `at`, or its first run by its `every`
job?.status;
job?.report; // what it last gave `report()`: `{ sent: 12, total: 50 }`
job?.error; // the message of what it last threw, `null` once it has worked again
```

A job's `steps` are those it has come to, in that order. One of `forEach()` says how far it is, and `items()` gives its
items, all it has come to or those with a `status`:

```ts
const invite = job?.steps.find((step) => step.name === 'invite');
invite?.status; // `running`, `done`, `failed`, `stopped` if it was cut short, or `unknown`
invite?.progress; // `{ total: 50, done: 12, failed: 2, unknown: 0 }`, `null` for one of `run()`

if (job) {
  const failed = await getJobs().items({ id: job.id, step: 'invite', status: 'failed' });
  failed[0]?.key; // which item it is
  failed[0]?.error; // the message of what it threw
}
```

The jobs service has `list()` and `byId(id)` too, and `start(id)`, `cancel(id)` and `destroy(id)` for one that's there.
`cancel(id)` stops one that runs, and otherwise cancels its next run, by its `at`, `retry` or `every`. `start(id)`
rejects with a `JobNotStartedError`, whose `reason` says why, if the job is gone from `jobs.ts` or its schema turns its
props down now. One that's `done` is deleted a week later, unless it has an `every`: `destroy(id)` doesn't delete that
either. `every` says when a job runs by itself, and `startsAt` when it's next to run.

### Jobs in the admin

To see them in the admin, run `npx tiny generate jobs`, or add the jobs resource to `src/tiny/resources.ts`: a list of
the jobs, those running first, then those scheduled, each with its status, error, steps, report and props, as it goes,
and when it runs by itself. A step that goes through a list shows how far it is, and the items that failed or are
`unknown`, by their `key`. Its buttons start a job with the props it has, now or again, cancel it or its next run, and
delete one that isn't running and has no `every`. One that has steps to go on from can also start over, which does them
all again. It takes the resource's options (`label`, `icon`, `isHidden`) too. All admins see the props, reports, errors
and keys, so they shouldn't have a token or a password in them.

```ts
import { jobs } from '@ampatspell/tiny/resources/defined/jobs/jobs';

export default defineResources(() => ({
  // …
  jobs: jobs(),
}));
```
