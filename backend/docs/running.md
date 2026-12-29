# Running the app

The database and files are kept in `.tiny/` in the working directory: the app's root in dev, wherever `node build` runs
in production. Set the bucket's variables there, `S3_ENDPOINT` and the
[others](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings), and the app backs them up to S3 each
day, to restore with `npx tiny restore` (see [Backups to
S3](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups-to-s3)). They're read from the environment, so
they aren't declared in `src/env.ts`.

## Request logging

Each request is logged once it's responded to, in dev and in production, unless
[`tiny({ logging })`](https://github.com/ampatspell/tiny/blob/main/vite/README.md#logging) leaves out `http`:

```
2026-12-29 15:29:04+02:00 [tiny] http    12.3ms   GET /about 200
2026-12-29 15:29:04+02:00 [tiny] http     1.8ms   query getCurrentUser 200
2026-12-29 15:29:04+02:00 [tiny] http     8.7ms ✗ command updateUser 500
```

- A remote function's request has its kind and name. One that fails is responded to with a 200 all the same, with the
  error in the body: the line has the error's status instead, such as 400 for invalid arguments. So does a command's
  when a query it refreshes fails. `handleError` notes those, so an app with its own calls tiny's from it.
- The time is local, with its offset but in dev, or in the time zone that `TINY_LOG_TIME_ZONE`, or else
  [`tiny({ logging: { timezone } })`](https://github.com/ampatspell/tiny/blob/main/vite/README.md#logging), has.
- Query strings aren't logged, as queries' arguments are in them, nor are bodies, IP addresses or users.
- An event stream is logged as it opens, not how long it stays open. The [events](events.md) sent on it are a scope of
  their own, `events`: `did-save → everyone (3 connection(s))`, without their data.
- `/_public/health` isn't logged. Nor is what never gets to `handle`: static files, and what SvelteKit turns down
  before it, such as a cross-site remote call.
- A page the browser has already is a 200, not the 304 it's sent: SvelteKit only finds that out after `handle`.

What an app puts before `tiny.handle` in `sequence()` isn't timed.

## Health

`/_public/health` responds with 200 if the app can read its database, else 503: for what runs the app, such as the
healthcheck in the `docker-compose.yml` that
[`tiny generate docker`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#generate-docker) adds. It checks
nothing else, so the app's own pages or a service it uses can't make it fail. It goes to [`onError`](modules.md#errors-module)
when it starts failing, not at each check, and the log says when it passes again. An app whose own hooks turn requests
away, such as those of anyone not signed in, has to let it through.

## Shutting down

In production, when the app is asked to stop (`SIGTERM`, as Docker does, or Ctrl+C), tiny ends its
[event streams](events.md), as adapter-node waits for every connection to close, for up to its `SHUTDOWN_TIMEOUT` of 30
seconds. The browsers connect again by themselves. It also aborts the `signal` of each
[job](server.md#work-that-outlives-a-request) the app started. Once the last request is done, and the jobs have ended, it closes
the database: it's on adapter-node's `sveltekit:shutdown`, so an app's own listener for that can't count on the
database.

The process then ends by itself, if nothing of the app's keeps it alive, such as a timer that isn't `unref()`ed.

It shuts down the same way when [`tiny restore`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#restore)
asks it to restart, for a backup to be swapped in as it starts. Then it doesn't wait for such a timer for longer than 10
seconds.

## Reloads in dev

In dev, saving a file that tiny's server is made with, such as `src/tiny/thumbnails.ts` or `emails.ts`, has the next
request open it again. The one before is stopped, as when the app shuts down: its event streams end, and the browsers
connect to the new one, and the `signal` of each [job](server.md#work-that-outlives-a-request) that runs aborts. Its
database is closed 10 seconds later, once its jobs have ended, so that requests it still handles can end. What was kept
from an earlier `await createTiny()` can't use the database after that: call it each time.
