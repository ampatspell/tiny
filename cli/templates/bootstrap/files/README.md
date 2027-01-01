# __name__

This app embeds tiny: a backend with an admin UI at `/_admin`, a SQLite database and file uploads. It is set up by
`tiny()` from `@ampatspell/tiny/vite` in `vite.config.ts`; what the app adds to it lives in `src/tiny`.

## src/tiny

- `resources.ts`: what the admin edits (`defineResources()`), each resource with its icon, loads and editors
- `resources/`: those resources' components and remote functions (`getDatabase()` from `@ampatspell/tiny/server`)
- `migrations/`: the app's database migrations, run as it starts (`npx tiny generate migration <description>` adds one)
- `database.ts`: the app's tables' types, written by `npx tiny types`
- `thumbnails.ts`: the thumbnails made of each image uploaded
- `roles.ts`: users' roles besides the default ones (`visitor` and `admin`), and which may upload files (`uploads`): by
  default, all but `visitor`
- `events.ts`: the events the server pushes to the app's browsers (`defineEvents()`), and whether visitors who aren't
  signed in get them too
- `validate.ts`: who may see which pages (`defineValidate()`, a tree of paths and their roles); by default, `/_admin`
  is for admins
- `jobs.ts`, which `npx tiny generate jobs` adds, for the app's background jobs by name (`defineJobs()`): `startJob()`
  from `@ampatspell/tiny/server` runs them. It adds them to the admin too, with tiny's own, such as backups
- `emails.ts`: the app's emails by name (`defineEmails()`), each with demo props, for `getEmails()` and `renderEmail()`
  from `@ampatspell/tiny/server`
- `emails/`: those emails, a Svelte component each, and the layout they share
- `markdown.ts`: the variants of markdown (`defineMarkdown()`) and the components each can use, such as `<Goose />`, for
  `@ampatspell/tiny/markdown/markdown.svelte`, the theme it highlights fenced code in, and variants
  of it, each with its own components, highlighting and theme
- `markdown/`: those components, a Svelte component each; markdown's styles are `src/lib/markdown.scss`, the backend's
  defaults with the app's changes
- `theme.ts`, which `npx tiny generate theme` adds, to change how tiny looks (`defineTheme()`): its colors, light and
  dark, and its font, in the admin and as `var(--tiny-…)` on the app's pages, and the themes of highlighted code
- `server.ts`: what the app's server code shares, such as an API client with its key, as `getServer()` from
  `@ampatspell/tiny/server`; the browser can't load it. `sendEmail()` sends emails with the `deliverEmail` it exports,
  and fails in production until there is one. In dev it logs them, but for those to the addresses in `devEmails`, which
  it can export too. `npx tiny generate resend` adds one that sends them with [Resend](https://resend.com), and an
  `onSignedUp` that sends the welcome email to whoever signs up
- `tiny.d.ts`: registers these with the backend (copied by bootstrap; don't edit)

`AGENTS.md` has a section for coding agents on how to build with tiny, which `CLAUDE.md` imports.

The database and files are in `.tiny`, kept out of git: `npx tiny generate bootstrap` adds it to `.gitignore`.

## Environment

The variables tiny reads, to copy into `.env` and fill in. An empty one counts as not set, but for `ORIGIN` and
`BODY_SIZE_LIMIT`: give those a value, or leave them out. Without `BODY_SIZE_LIMIT`, uploads over 512 KB fail.

In production, the app takes its URL to be `https://` and the request's `Host`. Set `ORIGIN` only where it isn't, such as
to `http://localhost:3000` without `https`, or behind a proxy that changes `Host`: with a wrong one, or without one it
needs, remote commands and forms are rejected as cross-site.

```sh
# The app's URL in production, if it isn't https:// and the request's Host
# ORIGIN=https://example.com

# Behind a proxy, the header it gives the client's address in, which attempts to sign in are limited by. The Dockerfile
# from `npx tiny generate docker` sets it: empty, for an app with no proxy in front of it
# ADDRESS_HEADER=x-forwarded-for

# The largest upload the app takes
BODY_SIZE_LIMIT=100M

# Emails, after `npx tiny generate resend`: EMAIL_FROM is such as "App <hello@example.com>"
RESEND_API_KEY=
EMAIL_FROM=

# Errors, after `npx tiny generate sentry`: where they're reported, and where the build uploads its source maps
SENTRY_DSN=
SENTRY_URL=
SENTRY_PROJECT=
SENTRY_AUTH_TOKEN=

# Backups to S3: all of these or none, but for S3_REGION (us-east-1). S3_PREFIX is the app's own folder in the bucket
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_PREFIX=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=

# Hours between backups (24), and days they're kept (30)
BACKUP_EVERY_HOURS=
BACKUP_KEEP_DAYS=

# The app's time zone, such as Europe/Riga, for jobs at a time of day and the log: where it runs without it, often UTC
TIMEZONE=
```

`vite dev` and the `docker-compose.yml` from `npx tiny generate docker` read `.env`; `node build` alone doesn't, so set
them in its environment. `TINY_WAIT_ON_ERROR=true` keeps an app that can't open its database up, waiting for
`npx tiny restore`: the `Dockerfile` sets it, so leave it out of `.env`.

## Commands

`npx tiny` picks one from a menu; `npx tiny <command>` runs one, and `npx tiny <command> --help` tells about it.

- `generate <name>`: add a resource (`list`, `single`, `daily`, `galleries`, …), an email or a migration; `resend`,
  which sends emails, `sentry`, which reports errors, `theme`, for tiny's colors and font, or `docker`; or `bootstrap`, tiny's defaults (safe to rerun)
- `migrate`: run pending migrations
- `rollback`: undo the latest migration
- `types`: generate the app's tables' types into `src/tiny/database.ts`
- `user`: add a user with a role, an admin by default, or change one's role or password
- `check`: format the app, check its types, lint it and build it
- `db`: open the database in litecli (uvx) or sqlite3
- `s3`: open the app's backups in the bucket in rclone
- `backup`: back the app's data up to S3
- `restore`: replace the app's data with a backup from S3
- `purge`: delete the app's data (`.tiny`)

## DevTools

In `vite dev`, the app has Svelte DevTools in the Vite DevTools dock. Its icon starts hidden:

- **Shift+Option+D** (Shift+Alt+D off macOS) shows the dock, and it stays shown in that browser. The first time, it
  asks for the one-time code the dev server prints in the terminal.
- **Option+X** (Alt+X), held, is the Svelte Inspector: click an element to open its component in the editor. It
  works with the dock hidden, once the browser has entered the code.

`tiny({ devtools: false })` turns them off.
