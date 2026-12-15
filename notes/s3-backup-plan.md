# Plan: backup and restore to S3

Back an app's data up to an S3-compatible bucket, and restore it: onto the same server, a new one, or between
development and production (see [Moving data between instances](#moving-data-between-instances)). Today's backups
([Backups](../server/README.md#backups)) are for undoing a migration: they're on the same disk, and only of the
database.

It's built into `@ampatspell/tiny-server` and set up with environment variables alone: no package to add, and nothing in
`src/tiny`. All of the [order of work](#order-of-work) is built, none of it released yet. How it behaves is in the
READMEs, of [server](../server/README.md#backups-to-s3) above all; this is why it's so. What's left to try is in
[Notes for building](#notes-for-building).

## What gets backed up

| In `.tiny`     | Uploaded                              | Why                                                              |
| -------------- | ------------------------------------- | ---------------------------------------------------------------- |
| Database       | Yes, a full compressed copy each time | `database.backup()` already makes a consistent copy              |
| Original files | Yes, each one once                    | They never change after upload, so only new ones are sent        |
| Thumbnails     | No                                    | They can be remade from the originals (see [Restore](#restore))  |
| `backups`      | No                                    | Copies made before migrations, only useful on the same server    |
| `secret`       | No                                    | Safer out of the bucket: without it everyone just signs in again |

In the bucket, where `<app>` is `S3_PREFIX`:

```
<app>/files/<id>/original
<app>/database/<timestamp>.sqlite.gz
<app>/database/<timestamp>.json      the files this copy needs, and its number of users
```

## Settings

All are environment variables. Setting the bucket's turns backups to it on:

| Variable                 | Default     | What it is                                                                             |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------- |
| `S3_ENDPOINT`            |             | The S3-compatible service's URL                                                        |
| `S3_REGION`              | `us-east-1` | The bucket's region                                                                    |
| `S3_BUCKET`              |             | The bucket                                                                             |
| `S3_PREFIX`              |             | The app's folder in the bucket                                                         |
| `S3_ACCESS_KEY_ID`       |             | The key that can read, write, list and delete in it                                    |
| `S3_SECRET_ACCESS_KEY`   |             | Its secret                                                                             |
| `BACKUP_EVERY_HOURS`     | 24          | Hours between backups to the bucket                                                    |
| `BACKUP_KEEP_DAYS`       | 30          | How long a copy of the database is kept there, with the files it needs                 |
| `BACKUP_KEEP_MIGRATIONS` | 5           | How many copies made before migrations are kept in `.tiny/backups`, with or without S3 |

Why not in `src/tiny/server.ts`: the bucket's keys have to be variables anyway, and a production build, such as the
Docker image, doesn't have that file's source for `tiny backup` and `tiny restore` to read. This way there's one place
for all of it, the app and the CLI read the same, and changing a setting takes a restart, not a build.

- The app and the CLI read them from `process.env`, so they aren't declared in `src/env.ts`. In dev, both read `.env`
  too, which Vite doesn't put there by itself.
- In Docker, the app gets them from the `.env` beside `docker-compose.yml` (see [The compose file](#the-compose-file)).
  An empty one counts as not set.
- With none of the bucket's set, there are no backups to it, and the app says so as it starts in production. With only
  some set, or a value that makes no sense, such as `BACKUP_KEEP_MIGRATIONS=0`, it doesn't start, and the error names
  the variable.
- `S3_PREFIX` has no default: two apps, or an app's development and production, in one folder would delete each other's
  files. So each instance has its own, such as `portfolio` and `portfolio-dev`.
- `BACKUP_EVERY_HOURS` counts from the latest backup in the bucket, not from when the app started: otherwise each deploy
  would restart the wait.
- Old copies are only deleted after a new one is uploaded, so the latest is never deleted, however old it is.
- Scheduled backups only run in production. In dev, `tiny backup` makes one. Nor do they, or a restore's swap, run
  during `vite build`: an app with prerendered pages starts there too.

## Backup

Runs inside the app, as often as the [settings](#settings) say, and on demand with `tiny backup`:

1. Copy the database locally with `database.backup()`.
2. Upload the originals that the copy lists and the bucket doesn't have. One deleted since the copy was made is skipped,
   and left off the list.
3. Upload its list of files, then the database, **last**: a database in the bucket has its files and its list there
   already. A list without its database is a backup that was cut short, and isn't offered.
4. Delete the local copy: left in `.tiny/backups`, it would count towards `BACKUP_KEEP_MIGRATIONS` and push out those
   made before migrations.
5. Delete the database copies older than `BACKUP_KEEP_DAYS`, then the files no remaining copy needs. If any copy's list
   can't be read, no files are deleted.

Only one backup or restore may run at a time, `tiny backup` included: step 5 of one could delete files another has just
uploaded, or is downloading. A lock in `.tiny` sees to that: SQLite's own, on an empty database, `backup.lock`, as the
system drops it with the process that has it, so a crash leaves nothing locked. What else a crash leaves, such as the
local copy, is deleted as the app starts.

- **One that fails** is tried again an hour later, not at once, though it's still due. It goes to `onError` when backups
  start failing, not each time, and the log says when they work again.
- **Shutting down stops one that runs,** without reporting it as failed: a first backup may take longer than a deploy
  waits. The next start goes on from there, as what's uploaded already isn't sent again.
- **Each that's made** is logged.

### Whose folder it is

A new server starts with an empty database. If its `S3_PREFIX` has the old server's backups, the schedule would back the
empty one up as the latest, and then delete the old ones past `BACKUP_KEEP_DAYS`, which is all of them if the old server
has been gone for that long. Two instances given the same `S3_PREFIX` by mistake would delete each other's files.

So `.tiny` remembers the folder it belongs to, from its first backup or restore there. If it doesn't belong to
`S3_PREFIX`, and that has backups already, then scheduled backups don't run, and the app reports that to `onError`.
Either `tiny restore` or `tiny backup`, which asks first, makes it the folder's. With `--from`, the folder restored from
stays the other instance's.

## Restore

The running app has the database open, so the data is swapped while it's down, as it starts:

1. `tiny restore` lists the backups, asks for confirmation, and downloads the chosen one to a holding folder in `.tiny`,
   if the disk has room for it beside the current data. Files the app has already are linked, not downloaded, as
   originals never change. The backups are those in `S3_PREFIX`, or in another instance's folder with `--from <prefix>`.
2. It checks the download before anything is replaced: that the database passes `pragma integrity_check`, and that each
   file on its list is there, whole. Only then is the folder marked as ready: one that isn't, such as after a deploy
   halfway, is never swapped in.
3. It asks whether to restart the app now, and if so leaves a file in `.tiny` that the running app looks for. Otherwise
   it waits for the next restart, whatever it's for, but for a day at most: then it's deleted, and that's logged. Else a
   deploy weeks later would put the old data back.
4. The app sees the file, deletes it, and shuts down: it ends its event streams, finishes the requests it's handling,
   closes the database and exits.
5. Whatever runs the app starts it again. In Docker the app is the container's main process, so the container stops with
   it, and `restart: unless-stopped`, which `tiny generate docker`'s `docker-compose.yml` has, starts the same container
   again. That also closes a terminal open in it, such as the one `tiny restore` ran in, which is done by then.
6. Before opening the database, the app moves the current database (with its `-wal` and `-shm`) and files aside and
   swaps in the download. `secret` stays. What was moved aside is kept for a week, or until the next restore, as it may
   take as much disk again: `tiny restore --undo` swaps it back, also at a restart.

- Why not close the database, swap and open it again in the same process: the services, and whatever app code keeps of
  them, hold on to the open database, and requests and background jobs may be using it. A new process has none of that.
- The swap can be cut short, such as by a crash or a power cut. It's made of renames within `.tiny`, so it's quick, and
  a start that finds one half done finishes it before opening the database.
- Run by hand (`node build`), nothing starts the app again, and it can't tell: the question in step 3 says so.
- Event streams have to be ended, as open ones hold up the shutdown until `SHUTDOWN_TIMEOUT`, 30 seconds. Browsers
  connect again by themselves.
- In dev, the dev server is restarted by hand.
- The swap is only made in a process that hasn't opened the database yet. In dev, `createTiny()` runs again in the same
  one, such as when tiny's `dist` changes, and what it opened before lives on: its hourly `sweep()` would find none of
  the restored files in its own database, and delete them all.
- The file that asks for a restart may be there when no app is running: one found as the app starts is deleted, as it
  has just restarted.

### When the app can't start

With a damaged database, say, or a migration that fails, the app exits as soon as it starts, and Docker starts it again,
over and over. Its container then has no terminal to run `tiny restore` in. So in Docker it waits instead:

1. `createTiny()` can't open the database: it logs why, gives that to `onError`, once, and waits. The container stays
   up, and the site is down, as the app isn't listening yet.
2. `npx tiny restore` is run in the container's terminal, such as Dokploy's, as it is when the app runs.
3. The app sees the file that asks for a restart, swaps the data in and starts, in the same process: nothing has the
   database open yet.

- It also tries again each minute, as Docker's restarts did, for what passes by itself, such as a locked database or a
  full disk.
- It's on with `TINY_WAIT_ON_ERROR=true`, which the template's `Dockerfile` sets with `ENV`. Elsewhere, such as
  `node build` by hand, the app exits with the error, as now.
- While it waits, it exits on SIGTERM itself: the server's own handler isn't there until it listens, and without one
  Docker would wait out `stop_grace_period` at the next deploy.
- It's done in tiny, not in `CMD`: in `node build || sleep infinity`, a shell is the main process, which doesn't pass
  SIGTERM on to the app, and the app never learns that the data was restored.
- A waiting container looks like a running one, in Dokploy too. So the [healthcheck](#the-healthcheck) is required: it
  fails while the app waits. The log and `onError` say why.
- `tiny restore` can't count the users in a damaged database: it says so, and goes on.

It's only for what `createTiny()` does. An app that fails before that, such as by an error in its own code or
`src/env.ts`, still exits, but there it's the code that needs fixing, not the data. If a restore is needed all the same,
it's run from a shell on the server, in a temporary container, in the folder with `docker-compose.yml`:

```sh
docker compose stop                                  # the app, which keeps restarting
docker compose run --rm <service> npx tiny restore   # only this command, not the app
docker compose up -d                                 # the app, which swaps the data in
```

The download is in the `.tiny` volume, so it outlives that container.

### What the app does next

Migrations then run as usual, so an older backup is brought up to date. One with migrations the build doesn't have isn't
swapped in but deleted, so that a later build doesn't do it by surprise: the app starts with the data it had, and
reports it to `onError`. A new server is the same: deploy, then restore.

The restored database says its thumbnails are made, but their contents aren't there, and the app only makes those whose
`size` is `null`. So the swap also sets `size` to `null` for every variant but `original`: the app then remakes them,
lazy ones when first read and the rest as it starts.

## The compose file

`docker-compose.yml` names each variable it passes on, so each new one means changing the file in every app. Instead, it
passes on all those in the `.env` beside it, and is changed once:

```yaml
services:
  <service>:
    build:
      context: .
      # Their values are in the .env too
      args: [SENTRY_URL, SENTRY_PROJECT, SENTRY_AUTH_TOKEN]
    pull_policy: build
    env_file:
      - path: .env
        required: false
    environment:
      BODY_SIZE_LIMIT: 100M
    volumes:
      - tiny:/app/.tiny
    restart: unless-stopped
    stop_grace_period: 35s
    healthcheck:
      test: curl -f localhost:3000/_public/health
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 5m
      start_interval: 1s
    logging:
      driver: json-file
      options:
        max-size: 10m
        max-file: '3'
```

With Dokploy, which clones the app's repository for each deploy and writes the variables set in its web interface to
that `.env`:

1. Once, in the app: update tiny to a release with `/_public/health`, then `npx tiny generate docker`, letting it
   replace `docker-compose.yml` and the `Dockerfile`. `git diff` shows what of the app's own went with it, such as
   `ports`, to put back. Commit and push.
2. Dokploy deploys it. Nothing is pasted there: the file comes from the repository.
3. From then on, a setting is changed in Dokploy's Environment, then Deploy: the bucket's, `BACKUP_…`, `ORIGIN`, or any
   the app adds.

- It needs Docker Engine 25 or later, for `start_interval`, and Docker Compose 2.24 or later, for `env_file` with
  `required: false`. Without a `.env`, the app starts with none of them.
- What only the build needs is in the same `.env`, the values at least. Its names stay in `args`, and in the
  `Dockerfile`'s `ARG`s, as `env_file` is only for the container that runs. That's a change of the file only when the
  build needs a new one, which is rare.
- The `.env` itself isn't given to the build: `.dockerignore` keeps it out. Else all of it, such as the bucket's keys,
  would be in the build's cache, and changing any setting would build the app again.
- The app that runs gets the build's variables too, `SENTRY_AUTH_TOKEN` included, and doesn't use them. Keeping that one
  from it would mean naming it twice, and the app has keys that matter more, such as the bucket's.
- What's set under `environment` wins over the `.env`, so it only has what isn't to be changed there.
- The playground's files are its own, not the template's, and are changed by hand. They're in `playground/`, and Dokploy
  writes the `.env` there, beside them (checked on its server).

### The healthcheck

It's required, not an extra. An app that [waits for a restore](#when-the-app-cant-start) is in a container that's up, so
without a healthcheck nothing outside the app tells it from one that works. With one, Docker marks the container
`unhealthy`, and Traefik, which Dokploy uses, doesn't route to it.

It's for showing and routing, not for restarting: Docker's `restart` acts on the app exiting, not on its health. Nothing
should restart an unhealthy container either, such as autoheal: that would close the terminal `tiny restore` runs in, or
cut a long migration short. What to mind:

- **The route comes first.** With the healthcheck but a tiny that doesn't have `/_public/health` yet, a site that works
  is `unhealthy`, and Traefik stops routing to it. So the compose file goes out with the tiny release that has the
  route, or after it, never before.
- **An app that waits is `starting` at first,** and `unhealthy` only once `start_period` and then 3 checks have passed,
  after some 6 minutes. Traefik routes to neither, and `onError` is told at once.
- **It can keep the site down longer.** Traefik doesn't route to a container until it's healthy, and the first check is
  only made after `interval`, 30 seconds by default. `start_interval: 1s` with a `start_period` checks each second while
  the app starts (Docker Engine 25 or later).
- **Starting can take a while.** The app only listens once it has swapped the data, copied the database and migrated it.
  `start_period` has to cover that: failed checks don't count during it, and a long one costs little, as it ends with
  the first check that passes.
- **It mustn't check too much.** A check that needs the bucket would take the site down with the bucket. One of `/`
  depends on the app's own pages. So tiny needs a route for it, such as `/_public/health`, which only reads the
  database: `select 1 from sqlite_master limit 1`, as a plain `select 1` never reads the file. It's run on a new
  connection each time: the open one answers from its cache, even when the file is damaged. It responds with 200, or
  503 if that fails.
- **It mustn't fill the log.** [Request logging](#request-logging) leaves the route out. Its query isn't logged either,
  as it doesn't go through Kysely. The route reports a failure itself, as `captureError` does: once when the check
  starts failing, not each time, which would flood Sentry. It logs once more when the check passes again. An app that
  logs requests in its own hooks has to leave the route out itself.
- **It doesn't say whether a restore worked.** If the copy isn't swapped in, the app is healthy with the data it had:
  that goes to `onError` and the log.
- **The image has no `curl`,** as it's a `slim` one: the template's `Dockerfile` installs it along with `litecli`.
  Without it every check fails, so the two files change together.

Two more about the container:

- **Only one container may use `.tiny` at a time,** deploys included. Compose stops the old one before it starts the new
  one, so that's already so. A host that overlaps them for deploys without downtime (Swarm's `order: start-first`)
  doesn't suit a tiny app.
- **Docker kills the app 10 seconds after asking it to stop,** as on a deploy, though it allows itself 30
  (`SHUTDOWN_TIMEOUT`). Ending the event streams makes that rare; `stop_grace_period: 35s` covers the rest. The restart
  after `tiny restore` has no such limit, as the app exits by itself.

## Moving data between instances

A small site, such as a portfolio or a landing page, can be filled in locally and then published with its content, or
its production data copied to work on locally. Both are a backup on one side and a restore on the other:

| Direction                | Where it's from                      | Where it's going                                        |
| ------------------------ | ------------------------------------ | ------------------------------------------------------- |
| Development → production | `tiny backup`                        | Deploy, then `tiny restore --from portfolio-dev`        |
| Production → development | A scheduled backup, or `tiny backup` | `tiny restore --from portfolio`, restart the dev server |

It replaces everything, and merges nothing:

- **Towards production, what changed there is lost,** such as new users or orders. It's for sites only edited in
  development, or for a site's first release. `tiny restore` says how many users and files each side has before it asks.
- **Users come along, with their passwords:** a development admin with a weak password becomes production's. Towards
  development, so do real people's emails, so nothing there should email them.
- **Code goes first:** development's database usually has newer migrations, so production needs the build with them
  before the restore.
- **Each side needs access to the other's folder,** so development's key can read production's backups. Where the
  service can limit a key to a folder, development's needs only to read production's, and the other way round.

Moving only the content, without users, would need to know which tables are content: not at first.

## Request logging

Not part of backups, and can be built on its own. In production nothing logs requests; in dev SvelteKit does, in its own
format. A third scope of `tiny({ logging })`, `http`, next to `database` and `files`, logs each one in both, once it's
responded to:

```
[tiny] http    12.3ms   GET /about 200
[tiny] http     1.8ms   query getCurrentUser 200
[tiny] http     4.1ms   command updateUser 200
[tiny] http     8.7ms ✗ command updateUser 500
```

Each scope is switched on its own in `vite.config.ts`, as `database` and `files` are already:

| `tiny({ logging })`               | Queries (`db`) | Files (`files`) | Requests (`http`) | SvelteKit's requests, in dev |
| --------------------------------- | -------------- | --------------- | ----------------- | ---------------------------- |
| not set, or `false`               | no             | no              | no                | yes                          |
| `true`                            | yes            | yes             | yes               | no                           |
| `{ http: true }`                  | no             | no              | yes               | no                           |
| `{ database: true, files: true }` | yes            | yes             | no                | yes                          |
| `{ database: true, http: false }` | yes            | no              | no                | no                           |

- `http: false` hides SvelteKit's lines too: otherwise switching requests off would only change who logs them.
- It's the same in dev and production, and part of the build. `vite.config.ts` can tell them apart by its `command`,
  such as to log only `http` in production, where logging each query is too much.
- The playground has `logging: true`, so it gets all three.
- Docker keeps a container's whole log by default, and a line for each request adds up. So [the compose
  file](#the-compose-file) limits it.

It's in the `handle` of `createTiny()`, with `createLog()` and `formatDuration()` as the other two:

- **Remote functions by kind and name:** they're most of the requests. The name is in `event.request.url`,
  `/_app/remote/<hash>/<name>`, as `event.url` may be the page it was called from. SvelteKit doesn't give the kind, but
  the request tells it:

| Request                                        | Kind          |
| ---------------------------------------------- | ------------- |
| `GET`                                          | `query`       |
| `GET` that accepts `text/event-stream`         | `query.live`  |
| `GET` with an argument in its path             | `prerender`   |
| `POST` of `application/x-sveltekit-formdata`   | `form`        |
| `POST` of JSON, with an `x-sveltekit-pathname` | `command`     |
| `POST` of JSON, without one                    | `query.batch` |

- **Their failures:** a remote function that fails still responds with 200, with the error in the body. `handleError` is
  told of it, so it notes it for the request, and the line has that instead of 200.
- **No query string,** only the path: a query's arguments are in it. Nor bodies, IP addresses or users.
- **Event streams** are logged when they open, as that's when they're responded to: how long they stay open isn't. The
  events sent on them are a fourth scope, `events`, which `true` turns on too: each one's type, who it's for and how
  many connections got it, not its data.
- **Left out:** `/_public/health`, always, as it reports its own failures.
- **Never seen:** static files, which are served before `handle`, queries run while a page renders, which aren't
  requests, and what SvelteKit turns down before `handle`, such as a cross-site remote call.
- **200, not 304,** for a page the browser has already: SvelteKit only finds that out after `handle`.

An app with its own hooks gets it through `tiny.handle`: what it puts before that in `sequence()` isn't timed.

### SvelteKit's lines in dev

SvelteKit has no option to turn off its own, such as `304 GET /_admin` and `200 ƒ query getCurrentUser()`, but it writes
them with Vite's logger. So where `http` is set, on or off, the `tiny()` plugin wraps the dev server's `logger.info` and
`logger.error`, and drops the lines that look like those: a status, then `ƒ` or a method and a path. All else, such as
errors and reloads, is let through.

- It goes by how the lines look: if SvelteKit changes that, they show again beside tiny's, and nothing else breaks.
- What never gets to `handle` is then logged by neither.
- SvelteKit's link a function's name to its file, in terminals that can. Tiny's don't.

## Limits

- **Changes since the last backup are lost,** up to a day's by default. A lower `BACKUP_EVERY_HOURS` costs little
  traffic, as only the database is sent again, but every copy is kept for `BACKUP_KEEP_DAYS`: hourly for 30 days is 720
  of them. [Litestream](https://litestream.io) streams changes within seconds, but it's a separate process and doesn't
  cover uploaded files.
- **The bucket must be private:** the database has emails and password hashes.
- **What's deleted in the app stays in its backups,** users included, until `BACKUP_KEEP_DAYS` have passed, and
  restoring one brings them back.
- **Whoever gets into the server can delete the backups too,** with the key it has. Versioning or object lock on the
  bucket, where the service has it, guards against that. It also keeps what tiny deletes, so it needs a rule that
  expires old versions, or the bucket only grows.

## Until then

Dokploy can back up a named volume to S3 on a schedule: in its Volume Backups, the one named `<app>_tiny`. It copies
everything each time, and has to stop the container meanwhile, an option there, so the database is consistent. Its
restore needs the volume not to be in use, nor to exist.

## Order of work

Each was to be a release of its own, with its changeset and its part of the READMEs. All six are built:

1. What the rest relies on: the app ends its event streams and closes the database as it shuts down, `/_public/health`,
   and [the compose file](#the-compose-file), whole, with `curl` in the `Dockerfile`. Deploys are better for it already,
   and the file doesn't change again.
2. Request logging. Nothing else needs it.
3. `BACKUP_KEEP_MIGRATIONS`, in place of `KEEP` in `server/src/database/backups.ts`: it needs no S3.
4. Backup: a small S3 client in `server` (not the AWS SDK, as every app would install it), the schedule, and
   `tiny backup`.
5. Restore: `tiny restore`, the app restarting itself, the swap at startup, waiting when it can't start (with
   `TINY_WAIT_ON_ERROR` in the template's `Dockerfile`), and `--undo`.
6. Moving between instances: `--from`, and the counts before confirming.

These have worked, thumbnails included, with a production build (`node build`, started again by a script as Docker
would) and a local S3 test server: restoring onto an empty server, restoring when the app can't start, undoing a
restore, and moving a site from development to production and back.

`cli/templates/docker` only reaches apps that run `tiny generate docker` after the release, and never the playground.

### The playground's Docker files

`playground/Dockerfile` and `playground/docker-compose.yml` are its own, so they're changed by hand, keeping their
comments and the `playground` service's name:

- [x] With step 1, `docker-compose.yml`: as [the compose file](#the-compose-file), `env_file`, the short `args`,
      `stop_grace_period`, `healthcheck` and `logging` included.
- [x] With step 1, `Dockerfile`: `curl`, installed along with `litecli`.
- [x] With step 5, `Dockerfile`: `ENV TINY_WAIT_ON_ERROR=true`.

The playground installs tiny from npm, so step 1's are deployed once the release with `/_public/health` is out and its
`package.json` has it: before that the healthcheck fails, and the site isn't routed to. After the deploy, `docker ps`
should say `healthy`, and the app should have its variables, such as `RESEND_API_KEY`, from the `.env`.

## Notes for building

What reading and trying the code showed, by step:

- **1, shutting down:** adapter-node (6.0.6) stops listening on SIGTERM, but emits `sveltekit:shutdown` only once every
  connection has closed, so the event streams have to be ended on SIGTERM itself, with a listener of tiny's own, and the
  database closed on `sveltekit:shutdown`. It never calls `process.exit()`: the process ends when nothing keeps it
  alive.
- **1, the health route:** next to `backend/src/routes/_public/files` and `events`. Its query is `check()` in
  `server/src/database/index.ts`.
- **2, failures:** `handleError` is given a copy of the remote function's event, so what it notes is keyed by
  `event.request`, which is the same object, such as in a `WeakMap`.
- **2, SvelteKit's lines:** tried with `stripVTControlCharacters()` from `node:util`, then
  `/^\d{3} (?:ƒ |(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) \/)/`, with `logger.info` and `logger.error` wrapped in
  `configureServer`.
- **3, the CLI:** `tiny migrate`, `rollback` and `types` make and prune local copies too, through `databaseOptions()` in
  `cli/src/app.ts`.
- **4, stopping a backup:** step 1 left what it needs in `createTinyServer()` (`server/src/index.ts`). A job run with
  `runJob()` isn't started once the app is stopping, and `close()` waits for it before closing the database, so it has to
  stop soon after `stopping.signal` aborts, as `files.thumbnails({ signal })` does.
- **5, restarting:** `closeOnShutdown()` (`backend/src/lib/server/index.ts`) already does all of step 4 of the restore
  on SIGTERM, so the app can send itself one: `process.kill(process.pid, 'SIGTERM')`. It's set up only once
  `createTiny()` has opened the database, so an app that waits has no listener of tiny's yet, and not in dev.
- **4 and 5, in a build:** commands that run there are marked `build: true` in `cli/src/commands/index.ts`, as `db` is,
  and can't load the app through Vite.
- **5, waiting:** the server listens only after `createTiny()` has resolved, as `hooks.server.ts` awaits it, so waiting
  in it is enough. A timer has to keep the process alive meanwhile.
- **Testing a build without the playground's data:** `.tiny` is in the working directory, so after
  `npm run build -w playground`, run `node <repo>/playground/build` in an empty folder, with `PORT` and `ORIGIN` set.
  For dev, copy `playground` without its `.tiny` and link the repo's `node_modules` into the copy.
- **Testing with S3:** [s3rver](https://github.com/jamhall/s3rver), from npm, runs a bucket locally, but doesn't check
  signatures. Those were checked against the examples in AWS's documentation of Signature Version 4.
- **Tried in Docker,** on 2026-12-16, with what `tiny generate docker` adds, the packages packed with `npm pack`, and
  [versitygw](https://github.com/versity/versitygw) as the bucket, which checks signatures: the healthcheck, backing up,
  restoring and undoing with Docker restarting the app, a new volume, a damaged database, with the container `unhealthy`
  while it waits, and restoring from a temporary container.
- **`docker compose run` builds first,** as the service has `pull_policy: build`: quick if nothing changed since.
- **Not tried yet:** a hosted S3 service, and the playground's own image, which installs tiny from npm, so only once it's
  released.
