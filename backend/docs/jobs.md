# Jobs

What takes longer than a request should, such as sending an email to each subscriber, is a background job, and so is
what runs by itself, such as a daily digest. An app defines its jobs by name, in `src/tiny/jobs.ts`, which
`npx tiny generate jobs` adds:

```ts
// src/tiny/jobs.ts
import { defineJobs, job } from '@ampatspell/tiny/jobs';
import { sendEmail } from '@ampatspell/tiny/server';
import * as v from 'valibot';

export default defineJobs(() => ({
  sendPost: job({
    // Its props, kept as JSON
    schema: v.object({ id: v.string() }),
    // Goes on as the app starts, if a deploy cuts it short
    isResumed: true,
    run: async ({ steps, database: { db } }, { id }) => {
      const post = await db.selectFrom('posts').select('title').where('id', '=', id).executeTakeFirstOrThrow();
      const subscribers = await db.selectFrom('subscribers').select(['id', 'email']).execute();

      await steps.forEach({
        name: 'send',
        items: subscribers,
        key: (subscriber) => subscriber.id,
        // Milliseconds between two emails
        pause: 150,
        // If the app is killed during an email, it's lost, rather than sent twice
        afterCrash: 'skip',
        run: ({ email }) => sendEmail({ name: 'post', props: { title: post.title }, to: email }),
      });
    },
  }),
}));
```

A command starts it, by its name:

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

A job is given `{ database, files, users, auth, events }`, as `getDatabase()` and the others need a request, and:

- `signal`, which aborts once it's [to stop](#stopping);
- `report()`, which says [how it's doing](#how-its-doing);
- `steps`, which it [doesn't do again](#steps) once they're done.

The jobs service isn't among those, and `getJobs()` needs a request too: in a job, it's `(await getTiny()).jobs`. A job
can start another one with `startJob()`.

## Starting one

`startJob()` from `@ampatspell/tiny/server` resolves once the job has started, not once it has ended. A job with the
same name and the same props is the same job, and runs once at a time. So props say what it's about, such as a post's
`id`, not what it works on. One with a default in the schema, such as `isTest: v.optional(v.boolean(), false)`, can be
left out: it's then the same job as with `isTest: false`.

| `status`    | What came of it                                                                             |
| ----------- | ------------------------------------------------------------------------------------------- |
| `started`   | It runs                                                                                     |
| `scheduled` | It runs at its `at`                                                                         |
| `running`   | It was running already, so nothing was started                                              |
| `stopping`  | The app is shutting down: with [`isResumed`](#after-a-restart), it runs once the app's back |

- To run it later, give `at`, a `Date`: `startJob({ name, props, at })`. It's `scheduled` until then, over restarts too,
  and in dev too. If the app is down at the time, it runs once that's back, and at once if the time has passed.
- Starting it again replaces the time, or runs it now without one. Cancelling or deleting it keeps it from running. What
  it loads by its props is as it is by then.
- In a transaction, give that to `startJob()` as `tx`, or it never ends: `startJob({ name, props, tx })`. The job then
  starts once the transaction is committed, and doesn't if it's rolled back.

## By itself

A job without props can run by itself, by its `every`:

```ts
export default defineJobs(() => ({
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

- A time of day is in the app's time zone, set with the environment variable
  [`TIMEZONE`](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings), such as `Europe/Riga`. Without
  it, that's the local one of where the app runs, usually UTC in Docker.
- As the app starts in production, it logs when each of them runs, a time of day with its time zone:
  `sendDigest runs each day at 07:00, Europe/Riga, next at 2026-12-31 07:00:00`.
- Its runs never overlap: one that's due while the last still runs starts once that has ended. If the app was down at
  the time, it runs once as the app starts, however many times it missed.
- It can be started by hand between its runs, but not with an `at`.
- One that failed, or was stopped or cancelled, runs again when it's next due.
- Cancelling it between its runs, by `getJobs().cancel(id)` or in the admin, skips the next one, and only that: neither
  a restart nor starting it by hand brings it back. `skippedAt` says which it is, until that has passed.

### In dev

Jobs run by themselves in dev as they do in production, once the app has had its first request: what came due while it
was off runs then, once. Saving a file that reloads the server only runs those with `'start'` again.

Its data can be a copy of production's, with real people in it. Their emails are held back: `sendEmail()` only sends to
[those the app lists](emails.md#who-gets-emails-in-dev). Nothing else is: a job that calls another service, such as one
that takes payments, does so in dev too, so give it a test key in dev's `.env`.

Only tiny's own [`backup`](#tinys-own-jobs) doesn't run by itself in dev.

## How it's doing

`report()` says how it's doing, as text or anything that's JSON, for the [admin](#in-the-admin) and `getJobs()`:

```ts
report({ indexed: 31, total: 50 });
```

It isn't awaited, and can be called for each item of a long list: it's saved once a second at most, and the last one
always. [Steps](#steps) that go through a list say how far they are without it.

The command that started a job has responded by the time it does anything, so a query it refreshes shows only the start.
Admins are sent `job-did-change` as it goes, for a page to refresh the query with `useEvent()`. For others, send an
[event](events.md) of the app's own, with the `events` it's given.

## Stopping

`signal` aborts when the app is asked to [shut down](running.md#shutting-down), the job is cancelled, or its `timeout`,
such as `{ minutes: 5 }` or `{ hours: 1 }`, is up. No [step](#steps) or item begins then, and a `pause` ends; the one
that's running can end, and is then done. Elsewhere, hand it to what takes one, or check `signal.aborted` between two
parts of the work, and return:

```ts
import { setTimeout } from 'node:timers/promises';

// Rejects at once when the job is to stop, which ends it
await setTimeout(150, undefined, { signal });
```

The database is closed only once the job has ended. One that ignores its `signal` holds up shutting down until it ends,
or until Docker kills the app, 10 seconds after asking by default.

One that's up against its `timeout` has failed. One that's cancelled, or stopped as the app shuts down, hasn't.

## When it fails

What a job throws is its `error`, and is reported as [`captureError`](modules.md#errors-module) does: once, until it has
worked again. `context` says what to report it with, besides its name. The props aren't by themselves, as they can have
what shouldn't get to an error tracker:

```ts
context: ({ id }) => ({ postId: id }),
```

With `retry: { hours: 1 }`, or `{ minutes: 5 }`, it runs again by itself that long after it failed, until it's done or
cancelled. It skips the [steps](#steps) that are done and does the rest again, so that has to be safe.

- If it's cut short as it's tried again, it's tried again after that too. One that failed before it had its `retry`
  isn't.
- With an `every` too, it runs at whichever comes first: a weekly one likely needs a `retry`.

## After a restart

Each deploy is a restart. With `isResumed: true`, a job that's cut short as the app stops or crashes is `waiting`, and
goes on by itself as the app starts again, in dev too. So does one that's started while the app is shutting down. It
skips the [steps](#steps) that are done and does the rest again, so that has to be safe. Without it, the job is
`stopped`, and runs again if it's started, or once it's next due.

- With an `every`, one that was cut short first ends that run. One that came due meanwhile runs once that has ended.
- If the app crashes three times in a row while a job runs, that has failed, and only runs once it's started by hand.
- Once a backup is [restored](https://github.com/ampatspell/tiny/blob/main/server/README.md#restoring), jobs that hadn't
  ended in it only run again if they're started by hand, as what they do may have been done since. One with an `every`
  goes on: at a time of day from the next such time, and with an interval at once, if it's due.

## Steps

A job that shouldn't do again what it has done already does it in named steps. Tiny remembers each that's done, and
skips it as the job runs again after it failed or was cut short:

```ts
run: async ({ steps }, { emails }) => {
  const { url } = await steps.run({ name: 'export', run: () => exportList() });

  await steps.forEach({
    name: 'invite',
    items: emails,
    key: (email) => email,
    run: (email) => sendEmail({ name: 'invite', props: { url }, to: email }),
  });

  await steps.run({
    name: 'notify',
    run: async () => {
      await notifyAdmins();
    },
  });
},
```

Stopped after 12 of 50 emails, it goes on with the same `url`, sends the other 38, then runs `notify`.

- `run()` resolves to what its step gives, which is kept as JSON, so not a `Date`. What it throws ends the job, unless
  the job catches it.
- If the job doesn't use what a step gives, drop it with braces, as `notify` does: `() => notifyAdmins()` would keep
  whatever that returns in the database, a token in it too. If it can't be JSON, such as a `BigInt`, the step fails once
  its work is done, and does it again the next time.
- `forEach()` runs its items one at a time. It goes on after one that throws, and throws at the end,
  `2 of 50 failed: …`. The next time runs those two. What an item gives isn't kept.
- An item is known by its `key`, so the list can be another the next time. Two with the same are one: an address that's
  in the list twice gets one email. Once all are done, it's skipped whole, and doesn't look for new ones.
- A name is used once in a run: a second time throws. A step whose name changes runs again. If it gives something else
  than it did, change its name: what's kept isn't checked.
- Don't call them in a transaction, which they wait for: neither would end.

### When they're forgotten

A job that's `done` forgets its steps when it's started again, and does it all anew. So does each run by its `every`,
however the last one ended: today's digest goes to those who got yesterday's too.

A `retry`, `isResumed`, or starting one that failed, was stopped or was cancelled, goes on from its steps. It
`isContinued` then, and keeps its report until it gives another. To do again what's done already,
`getJobs().start(id, { isStartingOver: true })` forgets them first.

### If the app is killed

If the app is killed as a step runs, nothing says whether it was done: an email may have been sent or not. `afterCrash`
says what to do with it the next time:

| `afterCrash` | The step                            | For                                                               |
| ------------ | ----------------------------------- | ----------------------------------------------------------------- |
| `'rerun'`    | Runs again. It's so without one     | Most work, which can be done twice                                |
| `'skip'`     | Is left as `unknown`, and is logged | What's worse twice than not at all: an email, or charging someone |

In a `forEach()`, that's the one item that was running. A `run()` that's skipped so resolves to `undefined`. It isn't
"exactly once": one that throws runs again with `'skip'` too, so an email that was accepted, but whose answer timed out,
is sent twice.

### Pages of a list

A `forEach()` needs its whole list. What comes a page at a time has a step for each page, which gives where the next one
begins:

```ts
run: async ({ steps }) => {
  let cursor: string | null = null;
  let page = 1;
  do {
    const from: string | null = cursor;
    // Saves the page's posts, and resolves to where the next page begins, or to `null` after the last
    cursor = await steps.run({ name: `page-${page}`, run: () => importPage(from) });
    page += 1;
  } while (cursor !== null);
},
```

### In a table of the app's

Steps go with their job, which is deleted a week after it's done. What outlives it, such as who got a post, so that
sending it again only reaches new subscribers, is for a table of the app's. The job then selects what's left, and needs
no steps:

```ts
// With `setTimeout` from `node:timers/promises`
run: async ({ signal, database: { db } }, { id }) => {
  const deliveries = await db
    .selectFrom('postDeliveries')
    .select(['id', 'email'])
    .where('postId', '=', id)
    .where('isSent', '=', 0)
    .execute();

  const setSent = async (deliveryId: string, isSent: 0 | 1) => {
    await db.updateTable('postDeliveries').set({ isSent }).where('id', '=', deliveryId).execute();
  };

  for (const delivery of deliveries) {
    // Before it's sent: if the app is killed in between, one email is lost, rather than sent twice
    await setSent(delivery.id, 1);
    try {
      await sendEmail({ name: 'post', props: { id }, to: delivery.email });
    } catch (error) {
      await setSent(delivery.id, 0);
      throw error;
    }
    await setTimeout(150, undefined, { signal });
  }
},
```

## tiny's own jobs

Tiny adds jobs of its own to an app's, with a `jobs.ts` or without:

| Job          | What it does                                                                       | `every`        |
| ------------ | ---------------------------------------------------------------------------------- | -------------- |
| `backup`     | Backs the app up to S3, if a bucket is set, and deletes old backups                | Each 24 hours  |
| `tidy`       | Deletes unused files, jobs done a week ago, and what backups and restores leave    | `{ hours: 1 }` |
| `thumbnails` | Makes the images' missing thumbnails, and deletes those that are no longer defined | `'start'`      |

They can't be changed or taken out, and a job of the app's own can't have one of their names: the app doesn't start, and
the error says so.

Only `backup` is set, with
[environment variables](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings), which `npx tiny backup`
reads too: the bucket's, `BACKUP_EVERY_HOURS`, and `BACKUP_KEEP_DAYS`, how long a backup is kept, 30 days without it.
Without the bucket's, it doesn't run by itself. Nor does it in dev, as with production's bucket in the `.env`, dev's
backups could become production's latest: there it's started with `startJob({ name: 'backup' })`, and `npx tiny backup`
does the same. It's in the admin's list once it has been started.

## Finding jobs

`getJobs()` gives the jobs that were started, and those with an interval or a time of day, in a request:

```ts
const job = await getJobs().find({ name: 'sendPost', props: { id } });
job?.status; // see below
job?.report; // what it last gave `report()`
job?.error; // the message of what it last threw, `null` once it has worked again
job?.every; // when it runs by itself, `null` if it doesn't
job?.startsAt; // when it's next to run, `null` if it isn't
```

| `status`     | What it is                                                                         |
| ------------ | ---------------------------------------------------------------------------------- |
| `scheduled`  | To run at its `at`, or for the first time by its `every`                           |
| `running`    | Running now                                                                        |
| `done`       | Finished                                                                           |
| `failed`     | It threw, or its `timeout` was up                                                  |
| `cancelling` | Asked to stop, and still running                                                   |
| `cancelled`  | It has ended after that, or its next run was cancelled                             |
| `waiting`    | Cut short as the app stopped, and goes on as it starts: it `isResumed`             |
| `stopped`    | Cut short as the app stopped, and runs only if it's started or by its next `every` |

A job's `steps` are those it has come to, in that order. One of `forEach()` says how far it is, and `items()` gives its
items, all it has come to or those with a `status`:

```ts
const send = job?.steps.find((step) => step.name === 'send');
send?.status; // `running`, `done`, `failed`, `stopped` if it was cut short, or `unknown`
send?.progress; // `{ total: 50, done: 12, failed: 2, unknown: 0 }`, `null` for one of `run()`

if (job) {
  const failed = await getJobs().items({ id: job.id, step: 'send', status: 'failed' });
  failed[0]?.key; // which item it is
  failed[0]?.error; // the message of what it threw
}
```

| Method                   | What it does                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `list()`, `byId(id)`     | All jobs, those with an `every` first, or the one with an id                             |
| `find({ name, props })`  | The one with a name and props                                                            |
| `items({ id, step, … })` | The items of a step                                                                      |
| `start(id)`              | Starts it again, with the props it has                                                   |
| `cancel(id)`             | Stops it if it runs, and otherwise cancels its next run, by its `at`, `retry` or `every` |
| `destroy(id)`            | Deletes it, unless it runs or has an `every`                                             |

- `start(id)` rejects with a `JobNotStartedError`, whose `reason` says why, if the job is gone from `jobs.ts` or its
  schema turns its props down now. `isValid` says so too: only then are its `props` typed.
- One that's `done` is deleted a week later, unless it has an `every`. The others stay until they're started again or
  deleted.

## In the admin

To see them in the admin, run `npx tiny generate jobs`, or add the jobs resource to `src/tiny/resources.ts`:

```ts
import { jobs } from '@ampatspell/tiny/resources/defined/jobs/jobs';

export default defineResources(() => ({
  // …
  jobs: jobs(),
}));
```

It's a list of the jobs, those with an `every` first, then the others. Among each, those running are first, then those
scheduled. Each has its status, error, steps, report and props, as it goes, and when it runs by itself. A step that goes
through a list shows how far it is, and the items that failed or are `unknown`, by their `key`.

Its buttons start a job with the props it has, now or again, cancel it or its next run, and delete one that isn't
running and has no `every`. One that has steps to go on from can also start over, which does them all again.

It takes the resource's options (`label`, `icon`, `isHidden`) too. All admins see the props, reports, errors and keys,
so they shouldn't have a token or a password in them.
