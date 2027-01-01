# @ampatspell/tiny-server

tiny's server-side core, with no SvelteKit in it: the database, migrations, users, sign-in, files and events. Apps don't
use it directly; [`@ampatspell/tiny/server`](https://github.com/ampatspell/tiny/blob/main/backend/docs/server.md) wraps
it for SvelteKit, and the [`tiny` command](https://github.com/ampatspell/tiny/blob/main/cli/README.md) uses it too.

## createTinyServer()

```ts
import { createTinyServer } from '@ampatspell/tiny-server';

const { database, files, users, auth, events, jobs, startJob, stop, close } = await createTinyServer({
  directory: '/path/to/app/.tiny', // database, files and the signing secret
  migrations, // the app's, keyed by file name
  thumbnails, // optional: made of each image saved
  jobs: defineJobs(() => ({ … })), // optional: what `startJob()` runs in the background, by name
  roles, // optional: all roles, the default ones included
  logging: true, // optional: log queries, file operations and events sent
  timezone: 'Europe/Riga', // optional: the time zone of the jobs' times of day and the log's, the local one without it
  backups, // optional: where the `backup` job backs up to, how often, and for how long: what `readSettings()` gives
  restores: true, // optional: swap in what `tiny restore` has ready, before the database is opened
  onError, // optional: report the errors it catches, such as to Sentry
  isDev: false, // optional: in development, a job that's cut short isn't taken for a crash
  isBuilding: false, // optional: as the app is built, the jobs are left alone, and none can be started
});
```

It opens `<directory>/database.sqlite`, backs it up if there are migrations to run, and runs them; if one fails, it
rejects and the app doesn't start. Backing it up, deleting unused files and making missing thumbnails are
[jobs](#tinys-own-jobs) of tiny's own, which it adds to `jobs`.

To shut down, call `stop()`, then `close()` once no request needs the database. `stop()` ends the event streams, which
would keep their requests open, and the background jobs: making missing thumbnails stops after the image it's at, and a
backup to S3 at once. `close()` waits for those jobs, then closes the database.

## Jobs

```ts
import { createTinyServer, defineJobs, job } from '@ampatspell/tiny-server';
import * as v from 'valibot';

const jobs = defineJobs(() => ({
  sendPost: job({
    schema: v.object({ id: v.string() }), // optional: its props, kept as JSON
    timeout: { minutes: 5 }, // optional: how long it may run
    retry: { hours: 1 }, // optional: how long after it failed it runs again by itself
    context: ({ id }) => ({ postId: id }), // optional: what its failure is reported with
    run: async ({ signal, report, database, events }, { id }) => { … },
  }),
  sendDigest: job({
    every: { day: '07:00' }, // optional, without a `schema`: when it runs by itself
    run: async ({ database }) => { … },
  }),
}));

const { startJob } = await createTinyServer({ …, jobs });
const { id, status } = await startJob({ name: 'sendPost', props: { id } });
```

`startJob()` runs a job in the background, given the services above, a `signal` that aborts once it's to stop,
`report()`, which says how it's doing, and [`steps`](#steps), which it doesn't do again once they're done. Each job has
one row in the database, in `jobs`, by its name and props: starting it again reuses that, and does nothing if it's
running, which `status` says. In a transaction, `tx` has to be given: the job then starts once that's committed. With
`at`, a `Date`, it's `scheduled` until then, over restarts too, and runs as the server starts if it was down at the
time. Starting it again replaces the time, or runs it now without one.

The `jobs` service has `list()`, `byId(id)` and `find({ name, props })`, which give jobs with their `status`, `error`
and `report`, their `every` and when they're next due, `startsAt`, and the [`steps`](#steps) they've come to. It also
has `items({ id, step, status })`, `start(id)`, `cancel(id)` and `destroy(id)`. `start(id)` goes on from the job's
[steps](#steps), or with `{ isStartingOver: true }`, forgets them first. It rejects with a `JobNotStartedError` if the
app no longer has the job, or its schema turns its props down now.

- What a job throws is its `error`, and is reported to `onError` with what its `context` gives: once, until it has worked
  again, and only logged meanwhile.
- `every` is `{ hours: 24 }`, counted from the last run's start, the first run at once; a time of day in `timezone`,
  `{ day: '07:00' }` or `{ monday: '07:00' }`; or `'start'`, once each time the server starts. One that's wrong throws.
  Such a job, but for one with `'start'`, has a row before its first run too, which is `scheduled`. It can be started by
  name between its runs.
- Its runs never overlap: one that's due while the last still runs starts once that has ended. One that came due while
  the app was down runs once as it starts.
- As the server starts, but with `isDev`, it logs when each of them runs:
  `sendDigest runs each day at 07:00, Europe/Riga, next at 2026-12-31 07:00:00`.
- `timeout`, `retry` and the interval of `every` take `hours`, `minutes` or both: `{ hours: 1, minutes: 30 }`.
- One that runs for longer than its `timeout` has failed. One that's cancelled hasn't, nor one that's cut short by
  `stop()`: that one is `stopped`, and runs again only if it's started, or once it's next due by its `every`.
- With `isResumed: true`, one that's cut short is `waiting` instead, and goes on as the server next starts, with `isDev`
  too. So does one that's started as the server stops. Its `startedAt` stays, and its `every` is counted from that: a
  run that's due by then follows it. It skips the [steps](#steps) that are done, and does the rest again, so that has to
  be safe.
- `cancel(id)` has one that runs stop, by its `signal`: it's `cancelling` until it has ended, then `cancelled`.
  Otherwise it cancels the next run, by the job's `at`, `retry` or `every`: for the last, only that one is skipped,
  `skippedAt`, and those after it run.
- One that failed runs again by its `retry`, but for the steps that are done, until it's done or cancelled, or by its
  `every` if that's sooner. One that's cut short as it's tried again is still to be tried.
- One that was running as the app crashed is `stopped`, or `waiting`, too, but has failed at the third crash in a row,
  and then runs only if it's started.
- One that's `done` is deleted a week later. The others stay until they're started again, or deleted by `destroy(id)`,
  which doesn't delete one with an `every`.
- Props are parsed by the `schema` again as they're read, so what it gives has to be JSON that it takes, and gives back
  the same. Those with a default in it can be left out of `startJob()` and `find()`.

### Steps

A job that shouldn't do again what it has done already does it in named steps. Each is a row in `job_steps`, which goes
with its job, and one that's done is skipped as the job runs again after it failed or was cut short:

```ts
run: async ({ steps }, { emails }) => {
  const { url } = await steps.run({ name: 'export', run: () => exportList() });
  await steps.forEach({
    name: 'invite',
    items: emails,
    key: (email) => email,
    pause: 150,
    afterCrash: 'skip',
    run: (email) => invite(email, url),
  });
},
```

- `run()` resolves to what its step gives, kept as JSON, and to the same when the step is skipped.
- `forEach()` runs a step for each item, one after another, `pause` milliseconds apart. An item is known by its `key`,
  text that isn't empty, so the list can be another the next time. It goes on after one that fails, and rejects at the
  end, `2 of 50 failed: …`: the next time runs those two. Once all are done, it's skipped whole.
- A name is used once in a run: a second time throws.
- Once the `signal` has aborted, no step or item begins, and both reject with its reason. The one that runs can end, and
  is then done. If it throws, it's `stopped`, not `failed`, and runs again.
- If the app crashed as a step ran, nothing says whether it was done. It runs again, or with `afterCrash: 'skip'`, it's
  left `unknown`, which is logged: `run()` then resolves to `undefined`. One that throws runs again either way.
- In a transaction, they wait for it, and never end.
- The service gives them in a job's `steps`, each with its `name`, `status`, `error`, and for one of `forEach()`, its
  `progress`: `{ total: 50, done: 12, failed: 2, unknown: 0 }`. `items({ id, step: 'invite', status: 'failed' })` gives
  its items, by their `key`, or all it has come to without a `status`. One that was running as the app crashed is
  `stopped`, until the job goes on.
- The next run goes on from them if it's by a `retry` or by `isResumed`, or if the job is started and wasn't `done`.
  They're forgotten first if it was, and for each run by its `every`, however the last one ended. Until then they stay,
  but for those of a job that's `done` and then given an `at`, or whose next run is cancelled.
- A run that has steps to go on from `isContinued`, and keeps the last `report()` until it gives another. Any other
  begins without one.

### tiny's own jobs

The server adds these to an app's `jobs`, which can't have one by any of their names:

| Job          | What it does                                                                                     | `every`        |
| ------------ | ------------------------------------------------------------------------------------------------ | -------------- |
| `backup`     | Backs the app [up to S3](#backups-to-s3), and deletes the backups that are too old               | `everyHours`   |
| `tidy`       | Deletes unused [files](#files), jobs done a week ago, and what backups and restores leave behind | `{ hours: 1 }` |
| `thumbnails` | Makes the images' missing thumbnails, and deletes those no longer defined                        | `'start'`      |

`everyHours` and `keepDays` are in the server's `backups`, and the rest can't be changed. Each says what it did with
`report()`, and has failed if it couldn't, as any other job.

## Exports

| Import                                     | What it is                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `@ampatspell/tiny-server`                  | `createTinyServer()` and everything below                                            |
| `@ampatspell/tiny-server/database`         | The database service, migrations and type generation                                 |
| `@ampatspell/tiny-server/errors`           | `createReport()` and `OnError`: reporting caught errors, for the browser too         |
| `@ampatspell/tiny-server/events`           | Events pushed to browsers, as Server-Sent Events                                     |
| `@ampatspell/tiny-server/files`            | Stored files and their thumbnails                                                    |
| `@ampatspell/tiny-server/users`            | Users, their roles and passwords                                                     |
| `@ampatspell/tiny-server/users/validation` | `validateEmail` and `validatePassword`, and their lengths, for the browser too       |
| `@ampatspell/tiny-server/id`               | `createId()`: a new Firestore-style id (`GZzHgqNYEZMNPaZq8xi1`), for the browser too |

## Database

[src/database](https://github.com/ampatspell/tiny/blob/main/server/src/database/index.ts): Kysely over better-sqlite3.

- `createDatabase<T>()` makes a `DatabaseService<T>`, in memory without a `directory`. Its `db` is a `Kysely<T>`; `T` is
  the server's `DB` by default, or an app's that extends it. It has `migrate()`, `executedMigrations()`,
  `pendingMigrations()`, `unknownMigrations()`, `latestMigration()`, `rollback()`, `backup()`, `tables()`,
  `generateTypes()` (with kysely-codegen), `check()`, which throws if the database can't be read, and `close()`.
- `openDatabase()` creates one and migrates it, backing it up first (see [Backups](#backups)).
- `rollbackDatabase()` undoes the app's latest migration with its `down`, backing it up first (`tiny rollback`).
- `addMigration(directory, description)` adds a migration file.
- `serverTables()` and `generateServerTypes()` work on an in-memory database with only the server's migrations.

Columns are snake_case in the database, as migrations write them (`gallery_id`), and camelCase in queries, their
results and the generated types (`galleryId`): `db` converts them with Kysely's `CamelCasePlugin`.

Text is given as it's kept, JSON too, so a query's result is what the generated types say: JSON is for the app to parse.

### Migrations

The server has its own
([src/database/migrations](https://github.com/ampatspell/tiny/blob/main/server/src/database/migrations/index.ts)):
`users` and `files`. They run together with the app's.

Migration files, the server's and the app's, are named `<timestamp>_<description>.ts`, with a UTC timestamp
(`YYYYMMDDHHMMSS`). Migrations may run out of order, so a server migration named before one of the app's that has
already run still runs.

Those pending run in one transaction: if one fails, none of them is applied, and the next start tries them again. So a
migration can't open a transaction of its own, nor run what SQLite doesn't allow in one, such as `vacuum`. Foreign keys
aren't enforced while they run, so a table can be dropped and rebuilt without deleting the rows that reference it; nor
does deleting a row delete those. Migrations that leave rows referencing missing ones fail.

Processes that migrate at the same time, such as a dev server and `tiny migrate`, take turns: the second waits for the
first, then runs what's still pending, if anything. It waits up to 5 seconds, then fails with `database is locked`.

A migration that has run but that the build doesn't have is logged and left alone, so the previous build starts on a
database a newer one has migrated. Whether it then works depends on the migration: adding a table or a nullable column
is safe, dropping or renaming one the previous build uses isn't. Do that in a later release, once nothing uses it.

### Backups

Before pending migrations run, or one is rolled back, the database is copied to
`<directory>/backups/<timestamp>-<random>.sqlite` (UTC, `YYYYMMDDHHMMSSmmm`), unless it's new. If it can't be, such as
on a full disk, nothing is migrated and the app doesn't start. The latest 5 are kept; one made for migrations that then
fail, or that another process runs first, is deleted.

They're for undoing a migration, not for losing the disk: they're on the same one, and are only of the database, not
of `files` ([backups to S3](#backups-to-s3) are for that). To go back to one, losing what was written since:

1. deploy the build from before the migration: a newer one would run it again;
2. stop the app;
3. in `<directory>`, delete `database.sqlite-wal` and `database.sqlite-shm`, if they're there, and copy the backup over
   `database.sqlite`;
4. start the app.

Files deleted since the backup was made are in it, but their contents are gone.

### Types

[src/database/schema.ts](https://github.com/ampatspell/tiny/blob/main/server/src/database/schema.ts) holds the server's
tables' types, generated from its migrations. Regenerate it after changing them:

```sh
npm run types -w @ampatspell/tiny-server
```

An app's own tables' types are generated by `tiny types` into its `src/tiny/database.ts`, whose `DB` extends this one.

## Files

[src/files](https://github.com/ampatspell/tiny/blob/main/server/src/files/index.ts): uploads, kept under `<directory>`,
with thumbnails made by [sharp](https://sharp.pixelplumbing.com/).

A table keeps a file by its id, in a column that references `files.id`. Files that nothing keeps delete themselves:

- `files.collect()` deletes files over an hour old that no such column holds. Only foreign keys count, not ids kept in
  JSON.
- `files.sweep()` deletes the folders that have no file's row.

So code only deletes or changes its own rows, never files, and uploads whose save failed are cleaned up too.

`files.attach(rows, 'fileId')` gives each row its `file` (`StoredFile`), in one query. `files.attach(rows, 'fileId',
['400x400'])` gives each file only those variants, so a public page needn't give out its originals.

Each thumbnail (`FileThumbnail`) is made when an image is saved, or, with `lazy: true`, when it's first read by
`files.variant()`. A lazy thumbnail needs a `plan`, which gives its content type and dimensions from the original's, so
its variant has them from the start; its `size` is `null` until it's made. Where the thumbnail made differs, such as a
pixel off from how sharp rounds, its variant takes the made one's. A variant read many times at once is made once.
`files.thumbnails()`, which the [`thumbnails` job](#tinys-own-jobs) calls, makes the missing thumbnails and plans the
missing lazy ones, and makes the planned ones that are no longer lazy.

## Backups to S3

[src/s3](https://github.com/ampatspell/tiny/blob/main/server/src/s3/backup.ts) backs the app's data up to an
S3-compatible bucket, with a small client of its own. Setting the bucket's [variables](#settings) turns it on. In the
bucket, where `<app>` is `S3_PREFIX`:

```
<app>/files/<id>/original
<app>/database/<timestamp>.sqlite.gz
<app>/database/<timestamp>.json      the files this copy needs, and its number of users
```

Each backup is a full copy of the database. Files never change, so each is uploaded once. Thumbnails aren't, as they're
made from the originals, nor is the signing secret: without it, everyone just signs in again.

- **On a schedule:** in production, [tiny's `backup` job](#tinys-own-jobs) makes one each `BACKUP_EVERY_HOURS`. When the
  next one is due is kept in the database, so restarting the app doesn't put it off, nor does a `tiny backup` in
  between, which makes one at any time. With `isDev`, the job only runs if it's started by name.
- **Old ones** are deleted by the job, once it has made one: those older than `BACKUP_KEEP_DAYS`, then the files that
  none of those left needs. The latest is never deleted. `tiny backup` does the same.
- **One that fails** is tried again an hour later. It goes to `onError` when they start failing, not each time, and the
  log says when they work again.
- **Shutting down** stops one that runs, and the next start makes it again. The files it had uploaded aren't uploaded
  again.
- **Only one at a time** runs, `tiny backup` included: `.tiny/backup.lock` sees to that.
- **Each instance has a folder of its own,** such as `portfolio` and `portfolio-dev`: `.tiny` remembers the one it was
  last backed up to, or restored from. If `S3_PREFIX` is another one, with backups in it, such as on a new server, the
  app doesn't back up to it and reports that to `onError`: an empty database would become the latest, and push the
  others out. `tiny restore` makes it this app's, or `tiny backup`, which asks first.

What to mind:

- The bucket must be private: the database has emails and password hashes.
- What changed since the last backup is lost with the server. A lower `BACKUP_EVERY_HOURS` only sends the database more
  often, but each copy is kept for `BACKUP_KEEP_DAYS`.
- What's deleted in the app, users included, stays in its backups until they're deleted.
- Whoever gets into the server can delete the backups too, with its key. Versioning or object lock on the bucket guards
  against that, with a rule that expires old versions, or it only grows.
- The database, compressed, and each file are uploaded in one request, which S3 limits to 5 GB.

`createTinyServer({ s3 })` takes the bucket, for the job; `backUp()` makes one, to a folder from `createBackupFolder()`.

### Restoring

The running app has the database open, so a backup is restored in two parts:

1. [`tiny restore`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#restore) downloads it to `.tiny/restore`
   and checks it: that the database isn't damaged, and that each file is there, whole. Files the app has already are
   linked, not downloaded.
2. As the app next starts, before it opens the database, it swaps that in. What it replaces is moved to
   `.tiny/replaced`, kept for a week or until the next restore: `tiny restore --undo` swaps it back, the same way.

`tiny restore` asks whether to restart a production app right away. The app then shuts down, as when it's [asked to
stop](https://github.com/ampatspell/tiny/blob/main/backend/docs/running.md#shutting-down), and what runs it starts it
again: Docker does, with the `restart: unless-stopped` that `tiny generate docker` sets; `node build` run by hand has to
be started by hand. In dev, stop the dev server and start it again.

- The signing secret stays, and so do the copies made before migrations.
- Migrations then run as usual, so an older backup is brought up to date. One from a newer build, with migrations this
  one doesn't have, isn't swapped in: that goes to `onError`, and the app starts with the data it had.
- Thumbnails are made again: lazy ones when first read, the others as the app starts.
- [Jobs](#jobs) that hadn't ended don't run again by themselves, as what they do may have been done since, such as an
  email sent: one that ran, or was to go on, is `stopped`, and one that waited for its `at` or `retry` is `cancelled`.
  The log says how many, and they can be started by hand. A job with an `every` goes on: at a time of day from the next
  such time, and with an interval at once, if it's due. So it is with `--undo`.
- A download waits for a day, then it's deleted: a deploy weeks later would put old data back.
- The swap is made of renames. One cut short, such as by a power cut, is finished at the next start.
- On a new server, deploy the app, then restore: from then on `S3_PREFIX`'s folder is this server's.

`prepareRestore()` and `requestUndo()` are the first part, and `createTinyServer({ restores: true })` does the second.

### When the app can't start

With a damaged database, or a migration that fails, the app exits, and Docker starts it over and over, so its container
has no terminal to run `tiny restore` in. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile`
sets, it waits instead: the site is down, but the container is up. It logs why and gives that to `onError`, once, and
tries again each minute, or at once when `tiny restore` has a backup ready and asks it to restart. The healthcheck fails
meanwhile, as the app isn't listening.

It's only for opening the data. An app that fails before that, such as by an error in its own code, or a
[setting](#settings) that makes no sense, still exits. To restore all the same, run this in the folder with
`docker-compose.yml`:

```sh
docker compose stop                                         # the app, which keeps restarting
docker compose run --rm <service> npx tiny restore          # only this command, not the app
docker compose up -d                                        # the app, which swaps the data in
```

### Moving data between instances

A backup of one instance can be restored in another, such as to publish a site filled in locally, or to work on a copy of
production's data:

| Direction                | Back up                              | Restore                                                      |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------ |
| Development → production | `tiny backup`                        | Deploy, then there `tiny restore --from portfolio-dev`       |
| Production → development | A scheduled backup, or `tiny backup` | `tiny restore --from portfolio`, then restart the dev server |

It replaces everything, and merges nothing: towards production, what changed only there, such as new users or orders, is
lost. Users come along with their passwords, so a development admin's weak one becomes production's, and real people's
emails get to development. Deploy the code first: development's database usually has newer migrations. Each side's key
has to be able to read the other's folder. The folder restored from stays the other instance's.

## Users and auth

- [src/users](https://github.com/ampatspell/tiny/blob/main/server/src/users/index.ts): add, find, change and delete
  users, each with an email, a role and, if given, a `fullName`; passwords are hashed, and a new one is 4 to 250
  characters (`passwordLength`), with no whitespace at either end (`validatePassword`). An email only has to look like
  one, 254 characters at most (`validateEmail`). The default roles are `visitor` (a new user's) and `admin`. The first
  user added is always an admin.
- [src/auth](https://github.com/ampatspell/tiny/blob/main/server/src/auth/index.ts): sign up, in and out with email and
  password, as JWTs. The signing secret is in `<directory>/secret`, created on first use. Where a token is kept is up to
  the caller; the backend keeps it in a cookie.

Each sign-in is a session, a row in `user_sessions`, which its token names: a token is valid for 30 days, while its
session is there. `auth.signOut(token)` ends that one. Changing a user's password ends all of theirs, but for the one
given as `keepSession`, and deleting a user all of them.

Attempts are limited, and counted in memory, so a restart forgets them. After as many as these, the next one has to
wait, and twice as long after each one more: `signIn`, even with the right password, and `signUp` reject with
`TooManyAttemptsError`.

| Attempts                                          | Wait                        |
| ------------------------------------------------- | --------------------------- |
| 5 wrong passwords for one email, from one address | 5 seconds, up to 15 minutes |
| 30 wrong passwords from one address               | 5 seconds, up to a minute   |
| 20 wrong passwords for one email, from any        | 1 second, up to 10          |
| 10 sign-ups from one address, whether they worked | 1 minute, up to an hour     |

The wait for an email stays short, so that a stranger can't keep its user out. An hour after the last wait, what was
tried is forgotten. `address` is the caller's to give: without it, only emails are counted.

## Events

[src/events](https://github.com/ampatspell/tiny/blob/main/server/src/events/index.ts) pushes events to browsers as
Server-Sent Events. `events.connect({ userId, role, sessionId })` makes a stream for a route to respond with
(`content-type: text/event-stream`); without a `userId` it is anonymous. Then:

- `events.send(userId, type, data)` sends to each connection of that user;
- `events.sendToRole(role, type, data)` to each connection of a user with that role, such as all admins;
- `events.broadcast(type, data)` to every connection, anonymous ones included.

Each event is one message, `data: {"type":"…","data":…}`, so a browser gets every type with one listener. Every 25
seconds a connection is sent a `: ping` comment, so proxies don't close it as idle.

When a user is changed or deleted, their connections are sent `user-did-change` (`{ id }`) and closed: the browser
connects again, as the user is now. Signing out closes that session's. `events.stop()` closes every connection, and any
made after it, for shutting down. `E`, the app's events by type, types `type` and `data`.

As a [job](#jobs) is scheduled, starts, reports, goes on with its steps, is cancelled, ends or is deleted, admins are
sent `job-did-change` (`{ id, name, status }`, without a `status` once it's deleted): once a second at most while it
runs.

Connections are kept in memory, in one process: an event reaches only the browsers connected to the process that sends
it. That fits one SQLite database behind one Node server; behind several, they would need a shared bus.

## Logging

With `logging: true`, each query is logged with its SQL, its parameters, how long it took (yellow from 10ms, red from
100ms) and any error, each file saved, read, deleted and swept, and each event sent: its type, who it's for and how
many connections got it, not its data. An object logs all but what's `false` in it: `{ database: false }` leaves out
the queries, `{ files: false }` and `{ events: false }` the others. A fourth scope, `http`, is each request, which
[`@ampatspell/tiny`](https://github.com/ampatspell/tiny/blob/main/backend/docs/running.md#request-logging) logs. What
backups to S3 and restores do is logged without `logging` too, in a scope of its own, `backup`. Migrations' queries
aren't logged; each migration that runs is reported by name. Colors follow the console: none with `NO_COLOR`, or when
piped.

Each message starts with the time, errors and migrations included: the local time with its offset, or with a `timezone`,
such as `Europe/Riga` or `UTC`, the time there, without one. An app sets that with [`TIMEZONE`](#settings); in dev, its
local time has no offset either:

```
2026-12-29 15:29:04+02:00 [tiny] http    12.3ms   GET /about 200
2026-12-29 15:29:04 [tiny] http    12.3ms   GET /about 200
```

It's for the whole process, from when `createTinyServer()` is called, but only for what tiny logs, not what the app does
with `console.log`, or `@ampatspell/tiny-sentry`.

A value given as `secret(value, label)` is logged as its label, `<token>` here, as users' password hashes are as
`<password>`. The query itself runs as with the plain value:

```ts
await db
  .insertInto('connections')
  .values({ id, token: secret(token, 'token') })
  .execute();
```

## Errors

Errors the server catches and carries on from, such as a thumbnail it can't make, or a job that fails, are logged with
`console.error`, then given to `onError`, if there is one: `{ message, error, context }`. `message` is what failed, as
logged; `context` what it failed for, such as `{ fileId }`. Nothing waits for `onError`, and if it throws or rejects,
that is only logged. `createFiles()` and `createUsers()` take an `onError` of their own.

```ts
import { createTinyServer, type OnError } from '@ampatspell/tiny-server';

const onError: OnError = ({ message, error, context }) => {
  tracker.capture(error, { message, tags: context });
};
```

## Settings

[src/settings.ts](https://github.com/ampatspell/tiny/blob/main/server/src/settings.ts) reads what's set with environment
variables alone, which the app and the [`tiny` command](https://github.com/ampatspell/tiny/blob/main/cli/README.md) both
read, so that they do the same:

| Variable               | Default     | What it is                                                                                       |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `S3_ENDPOINT`          |             | The S3-compatible service's URL, such as `https://s3.eu-central-1.amazonaws.com`                 |
| `S3_REGION`            | `us-east-1` | The bucket's region                                                                              |
| `S3_BUCKET`            |             | The bucket                                                                                       |
| `S3_PREFIX`            |             | The app's folder in the bucket, such as `portfolio`: each instance needs its own                 |
| `S3_ACCESS_KEY_ID`     |             | The key that can read, write, list and delete in it                                              |
| `S3_SECRET_ACCESS_KEY` |             | Its secret                                                                                       |
| `BACKUP_EVERY_HOURS`   | 24          | Hours between [backups to S3](#backups-to-s3)                                                    |
| `BACKUP_KEEP_DAYS`     | 30          | Days a backup in S3 is kept, with the files it needs                                             |
| `TIMEZONE`             | local       | The time zone of the [jobs'](#jobs) times of day and the [log](#logging), such as `Europe/Riga`  |
| `TINY_WAIT_ON_ERROR`   | `false`     | With `true`, an app that can't open its database [waits for a restore](#when-the-app-cant-start) |

Numbers are whole, 1 or more. One that's empty counts as not set. With one that makes no sense, such as
`BACKUP_KEEP_DAYS=0`, or only some of the bucket's, the app doesn't start, and the error names it.

They're read from `process.env`, and in dev, or as the app is built, from the app's `.env` too, so they aren't declared
in `src/env.ts`. `readSettings(environment)` gives them, from what `readEnvironment(root, { dotenv })` reads;
`createTinyServer()` takes them as options.

## Development

```sh
npm run build   # tsc
npm run watch   # tsc --watch
npm run types   # regenerate src/database/schema.ts
npm run check
```
