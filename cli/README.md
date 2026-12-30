# @ampatspell/tiny-cli

The `tiny` command, which apps get as the `tiny` bin of `@ampatspell/tiny`. Run it in an app's directory:

```sh
npx tiny                    # pick a command from a menu
npx tiny <command>          # run one
npx tiny --help             # list the commands
npx tiny <command> --help   # about one command
```

A group, such as `generate`, holds commands of its own: `npx tiny generate <command>` runs one, plain
`npx tiny generate` picks one from a menu, and `npx tiny generate --help` lists them.

It runs only in a tiny app's folder: one whose `package.json` depends on `@ampatspell/tiny`. Anywhere else, such as a
parent folder, it stops before doing anything.

A `tiny` installed elsewhere, such as globally, hands over to the app's own: the `@ampatspell/tiny-cli` that the app's
`@ampatspell/tiny` installs, so the CLI matches the tiny the app depends on. Only when the app has none installed does
it run itself.

In this repository, run it in the playground with `npm run tiny -w playground`.

## Commands

| Command                               | What it does                                                     |
| ------------------------------------- | ---------------------------------------------------------------- |
| `generate bootstrap`                  | Add tiny's defaults to an app made with `sv create`              |
| `generate docker`                     | Add a Dockerfile and docker-compose.yml                          |
| `generate resend`                     | Send the app's emails with Resend                                |
| `generate sentry`                     | Report the app's errors to Sentry, and upload its source maps    |
| `generate theme`                      | Add a `theme.ts`, to change tiny's colors and font               |
| `generate migration [desc…]`          | Add a migration                                                  |
| `generate email [name]`               | Add an email                                                     |
| `generate message`                    | Add an index page: a message over a background photo             |
| `generate galleries`                  | Add photo galleries, each with a public page                     |
| `generate users`                      | Add the users' accounts and roles to the admin                   |
| `generate emails`                     | Add the app's emails to the admin, each rendered with its sample |
| `generate jobs`                       | Add the app's background jobs to the admin, and tiny's own jobs  |
| `generate single [name]`              | Add a single resource                                            |
| `generate list [name]`                | Add a list resource: `--item` names one of its items             |
| `generate daily [name]`               | Add a daily resource: a photo a day, with its public page        |
| `migrate`                             | Run pending migrations                                           |
| `rollback [--yes]`                    | Undo the app's latest migration                                  |
| `types`                               | Generate the app's tables' types into `src/tiny/database.ts`     |
| `user [email]`                        | Add a user with a role, an admin by default, or change one       |
| `check`                               | Format the app, check its types, lint it and build it            |
| `db`                                  | Open the database in litecli, or sqlite3                         |
| `s3 [--all]`                          | Open the app's folder in the bucket in rclone                    |
| `backup [--keep-days <days>] [--yes]` | Back the app's data up to S3                                     |
| `restore [backup]`                    | Replace the app's data with a backup from S3                     |
| `purge [--yes]`                       | Delete the app's data (`.tiny/`)                                 |

A command refuses options and arguments it doesn't take, and shows its usage, before it does anything.

### generate

Adds to the app from the CLI's templates, in [templates](https://github.com/ampatspell/tiny/tree/main/cli/templates),
which ship with it: what a CLI adds is what its version knows, offline. Plain `tiny generate` picks one from a menu. One
that takes a name (`migration`, `email`, `single`, `list`, `daily`) asks for it if it isn't given; the others ask
nothing, but before overwriting one of the app's files. After one that adds migrations, timestamped now, it migrates and
writes the types, as `types`.

Last, it runs the app's `format` script, if its `package.json` has one, as `sv create`'s with Prettier does, so nobody
has to. That formats the whole app, as the script does, not only what was generated. `types` does the same.

Without a terminal to ask in, as when a coding agent runs it, a generator keeps the files the app already has, and ends
by listing them, with where the template's are. With `--overwrite`, it replaces them without asking, the app's changes
included. Those that copy files an app may already have take it: `bootstrap`, `docker`, `sentry`, `theme`, `message`,
`galleries` and `users`. A file that's the same as the template's is kept, and not asked about.

A template is a folder: its `files`, copied into the app as they're laid out, those in `src/tiny/migrations` timestamped
as they're copied (`create_galleries.ts` becomes `<timestamp>_create_galleries.ts`), each with an `up` and a `down`;
and what it merges into the app's files, such as a resource's `resources.ts`, `defineResources` with its one entry.
`__name__` and `__Name__`, in paths and contents, are the name given (`posts` and `Posts`).

The app's files are edited where [sv-utils](https://svelte.dev/docs/cli/sv-utils) parses them, as text: what's added is
inserted as the template writes it, and the rest of the file stays as it is, until the app is formatted.

#### generate bootstrap

Adds tiny's defaults, in order. It adds what the app doesn't have yet, so it's safe to rerun:

- `package.json`: `@sveltejs/adapter-node` and `sass-embedded`, installed with npm as dev dependencies, those the app
  doesn't depend on, and `@sveltejs/adapter-auto` (`sv create`'s) uninstalled if it does; and in `allowScripts`, the
  install scripts of `better-sqlite3`, `@parcel/watcher` and `fsevents` denied, those it has no entry for, as each
  ships its binary prebuilt;
- `vite.config`: `tiny()` in its plugins, and in `sveltekit({ … })` remote functions and `await` in components, if
  they aren't set; `vitePreprocess()` if nothing preprocesses, which emails' SCSS needs; and `@sveltejs/adapter-node`
  if no adapter is, or `@sveltejs/adapter-auto` (`sv create`'s). It warns of what it can't check, such as an option set
  to `false`;
- `package.json`: the `#tiny/*` import of `src/tiny`;
- `.gitignore`: `.tiny`, if the app has a `.gitignore`;
- `src/tiny/thumbnails.ts`, `roles.ts`, `events.ts` and `validate.ts`, and `tiny.d.ts`, which registers them with the
  backend;
- `src/tiny/server.ts`: what the app's server code shares, which the browser can't load: nothing yet. It sends
  no emails until `generate resend`;
- `src/tiny/jobs.ts`, the app's background jobs: only tiny's own yet, which back it up and tidy up;
- `src/tiny/emails.ts`, with a welcome email, and the emails' `layout.svelte`;
- `src/tiny/markdown.ts`, the components markdown can use, with a `Goose`, `markdown/goose.svelte`;
- `src/lib/global.scss`, `src/lib/markdown.scss` and `src/routes/+layout.svelte`: the reset, those styles and fonts;
  `markdown.scss` uses the backend's markdown styles, which only the admin has of its own, for the app to change;
- `README.md`: about tiny in the app, with the environment variables to copy into `.env`, titled with the app's name
  from `package.json`;
- `AGENTS.md`: a section about tiny, for coding agents, which imports the guide that comes with `@ampatspell/tiny`,
  [agents.md](https://github.com/ampatspell/tiny/blob/main/backend/agents.md): where its docs are, how to add a
  resource, what not to do and how to check a change. Updating tiny updates the guide, so the section needs no renewing,
  and is the app's to edit: it's never replaced, not even with `--overwrite`. An `AGENTS.md` the app has, such as the
  one `sv`'s `ai-tools` adds, gets it at its end;
- `CLAUDE.md`, which Claude Code reads: an import of `AGENTS.md`, unless it, or `.claude/CLAUDE.md`, has one.

On an app just made with `sv create`, use `--overwrite`, or say yes to replacing its `README.md` and `+layout.svelte`.

Then it runs `migrate` and `types`, which writes `src/tiny/database.ts`.

#### generate docker

Adds what builds the app into a Docker image and runs it: a `Dockerfile`, its `.dockerignore` and `docker-compose.yml`,
whose service is named after the app, from its `package.json` name (without its scope). The image installs the app's
dependencies with `npm ci`, so the app needs a `package-lock.json`, builds it, and serves `build` with node on port 3000. `.tiny` (the database, the signing secret and files) is a volume. `npx tiny db` in the container's terminal opens
the database in litecli.

The app gets every variable in the `.env` beside `docker-compose.yml`, if there is one, so a new one needs no change of
that file: `ORIGIN`, the app's URL, needed if it isn't `https://` and the request's `Host`, `BODY_SIZE_LIMIT`, the
largest upload it takes, such as `100M` (512 KB without it), `RESEND_API_KEY` and `EMAIL_FROM`, which
`src/tiny/server.ts` sends emails with, `SENTRY_DSN`, for an app that reports its errors with `@ampatspell/tiny-sentry`,
the bucket's that it's [backed up to](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups-to-s3), or
the app's own. Those set in the shell aren't passed on. `.dockerignore` keeps `.env` out of the image. Publish the app's
port (`ports: ['3000:3000']`), or put it behind a proxy.

The `Dockerfile` sets `ADDRESS_HEADER` to `x-forwarded-for`, where a proxy such as Traefik gives the client's address:
attempts to sign in are [limited](https://github.com/ampatspell/tiny/blob/main/backend/docs/access.md#signing-in-and-up)
by it. With the port published and no proxy, set an empty `ADDRESS_HEADER=` in the `.env`, or anyone could make theirs
up.

A healthcheck asks [`/_public/health`](https://github.com/ampatspell/tiny/blob/main/backend/docs/running.md#health)
whether the app works, with the `curl` the `Dockerfile` installs, so update the two files together, and tiny to a
release that has that route first: without either, a proxy that only routes to healthy containers, such as Traefik,
doesn't route to the app. While the app starts, for up to 5 minutes, it's checked each second. The container's log is
kept to 3 files of 10 MB.

The `Dockerfile` sets `TINY_WAIT_ON_ERROR`, so an app that can't open its database keeps its container up, for
`npx tiny restore` to be run in its terminal (see [When the app can't
start](https://github.com/ampatspell/tiny/blob/main/server/README.md#when-the-app-cant-start)). Only one container may
use the volume at a time, deploys included, which is how Compose does it.

It needs Docker Engine 25 and Docker Compose 2.24, or later.

From the shell or the `.env`, the build gets `SENTRY_URL`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` as build args: what the
`sentry()` that `generate sentry` adds to the Vite config uploads source maps with. Without all three, it
uploads none. The final image doesn't have them, but the token may stay in the build cache of where it's built.

#### generate resend

Sends the app's emails, those `sendEmail()` renders, with [Resend](https://resend.com), by
[`@ampatspell/tiny-resend`](https://github.com/ampatspell/tiny/blob/main/resend/README.md). It adds what the app doesn't
have yet, so it's safe to rerun:

- `package.json`: `@ampatspell/tiny-resend`, installed with npm as a dependency;
- `src/env.ts`: `RESEND_API_KEY` and `EMAIL_FROM` (such as `App <hello@example.com>`), both optional: set them in `.env`
  and where the app runs. Without them, emails fail in production. In dev they're logged with them too, but for [those
  the app lists](https://github.com/ampatspell/tiny/blob/main/backend/docs/emails.md#who-gets-emails-in-dev);
- `src/tiny/server.ts`: `deliverEmail`, which sends them; and `onSignedUp`, which sends bootstrap's welcome email to
  whoever signs up, if `src/tiny/emails.ts` still has it. Either is kept if the app has its own.

#### generate sentry

Reports the app's errors to [Sentry](https://sentry.io), or a server that takes its events, such as rustrak, with
[`@ampatspell/tiny-sentry`](https://github.com/ampatspell/tiny/blob/main/sentry/README.md). It adds what the app doesn't
have yet, so it's safe to rerun:

- `package.json`: `@ampatspell/tiny-sentry`, installed with npm as a dependency;
- `vite.config`: `sentry()`, last in its plugins. A production build uploads its source maps if `SENTRY_URL`,
  `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` are set, in `.env` or the environment it builds in;
- `src/env.ts`: `SENTRY_DSN`, public and optional, where errors are reported to;
- `src/tiny/errors.ts`: the `onError` that reports them, on the server and in the browser. Without `SENTRY_DSN`, they're
  only logged.

#### generate theme

Adds `src/tiny/theme.ts`, which sets tiny's
[theme](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md): its main colors, light and dark, the themes of
highlighted code, and its font and text sizes. They are tiny's own, so nothing looks different until they're
edited. Remove those you don't change, to have tiny's of a later version.

#### generate migration

Adds `src/tiny/migrations/<timestamp>_<description>.ts` (UTC, `YYYYMMDDHHMMSS`), asking for the description if it isn't
given. The new migration's `up` throws until you write it: a dev server runs new migrations as they appear, and an
empty one would be recorded as done. Its `down`, which `tiny rollback` runs to undo `up`, throws until written too.
The command doesn't load the app, so it also works while the app's Vite config doesn't.

#### generate email

Adds an email, named as given or asked for: lower case letters and digits, such as `invite`. Writes
`src/tiny/emails/<name>.svelte`, a greeting in the emails' `layout.svelte` with a `name` prop, and defines it in
`src/tiny/emails.ts`, `<name>: email({ component, sample: { name: 'Zeeba' } })`, creating it if the app has none.
Write its subject, content and props from there. It warns if the app has no `layout.svelte`, which
`tiny generate bootstrap` copies.

#### generate message, galleries, users, emails and jobs

Add a ready-made resource, named as its template: its files (asking before overwriting one), its migration, and its
entry in `src/tiny/resources.ts`, `<name>: single({ … })` or `<name>: list({ … })`, with `single` or `list` imported
beside `defineResources`. `emails` and `jobs` are the backend's own resources, `emails: emails()` and `jobs: jobs()`,
with no files. Each warns of the thumbnails it uses that `src/tiny/thumbnails.ts` doesn't define:

- `message`: a single resource, the message, the index page (`src/routes/+page.svelte`) that renders it over a
  background photo, and the admin's dashboard (`src/tiny/dashboard.svelte`) that shows it;
- `galleries`: a list of photo galleries, each named, with a permalink, the aspect ratio most of its photos have, an
  optional description in markdown, and its public page,
  `src/routes/galleries/[permalink]/[[index]]/+page.svelte`, where its photos are swiped through, or picked in a grid,
  each with an address of its own. It installs
  [`@ampatspell/tiny-images`](https://github.com/ampatspell/tiny/blob/main/images/README.md), whose carousel and grid
  show them, with npm as a dependency, unless the app has it;
- `users`: the app's users, their emails, full names and roles, for an app that extends the `users` table or their
  screen. One that doesn't can add the backend's own, `users: users()`, by hand instead: see
  [Users in the admin](https://github.com/ampatspell/tiny/blob/main/backend/docs/access.md#users-in-the-admin);
- `emails`: the app's emails, each rendered with its sample;
- `jobs`: the app's [background jobs](https://github.com/ampatspell/tiny/blob/main/backend/docs/jobs.md), each with how
  it's doing, to start and cancel. It also adds tiny's own jobs, `...tiny({ … })`, to `src/tiny/jobs.ts`, first, unless
  it has them, as without them the app isn't backed up. If there's no `jobs.ts`, it adds the one
  `tiny generate bootstrap` copies.

#### generate single

Adds a single resource, one row edited in the admin, named as given or asked for: lower case letters and digits, such
as `about` (and `About` where its template has `__Name__`). It adds:

- `src/tiny/migrations/<timestamp>_create_<name>.ts`, timestamped now: its table, with only an `id`;
- `src/tiny/resources/<name>/`: `<name>.remote.ts` (its query, which inserts the row the first time, and its save
  command), `<name>.svelte.ts` (its editor, with no fields yet, and a blank `knownErrors`, for [errors shown beside
  their fields](https://github.com/ampatspell/tiny/blob/main/backend/docs/fields.md#why-a-save-failed)) and
  `page.svelte` (its editor's page, a placeholder);
- its entry in `src/tiny/resources.ts`.

Then it migrates and writes the types, as `types`. It stops before writing anything if the app already registers the
name, has one of its files, or has a migration that creates its table.

#### generate list

Adds a list resource, rows added, edited and deleted in the admin, as `generate single` adds a single one, named such as
`posts` (`getPosts`, `PostsList`). Its `<name>.remote.ts` has its items' query (for the sidebar, which shows each item's
`id`), an item's query, and its create, save and delete commands.

One of its items is called after the list, without its plural: a `post` (`Post`, `getPost`, `createPost`, `PostEditor`),
a `category` of `categories`. A name that doesn't end as a plural keeps it, with `Item` after: `journalItem`
(`JournalItem`, `getJournalItem`). `--item` calls it something else, as an irregular plural needs:

```sh
npx tiny generate list people --item person
```

#### generate daily

Adds a list of photos, one a day, each numbered, dated and captioned, as `generate list` adds a list, named such as
`journal`, its items named the same way, or with `--item`. On top of a list's files it adds `item.svelte`, its items in the sidebar, and its public page,
`src/routes/<name>/+page.svelte`, its list's `frontend`. Its list's "Add new" adds the oldest of the
last 7 days that has no item yet, at once; `START` and `TIME_ZONE` in `<name>.svelte.ts` say from which day and in whose
today. It uses the `400x400` and `2048x2048` thumbnails, and warns if the app's `src/tiny/thumbnails.ts` doesn't define
them.

### migrate

Runs the server's and the app's pending migrations, without starting the app. It loads the migrations through the app's
own Vite config (nothing listens) and opens the same `.tiny/database.sqlite`. The database is first backed up to
`.tiny/backups`, which keeps the latest 5, as when the app starts (see
[Backups](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups)). They run in one transaction: if one
fails, none is applied (see [Migrations](https://github.com/ampatspell/tiny/blob/main/server/README.md#migrations)).
Picked from the menu, it also runs `types`.

### rollback

Undoes the app's latest migration, the one that ran last, once you confirm (or with `--yes`), by running its `down`: in
a transaction, having backed up the database to `.tiny/backups`, as `migrate`. What `down` drops goes with its data. Run
it again to undo the one before; the server's own migrations are never undone. It stops, with nothing undone, if the
migration has no `down`, or if the app no longer has its file.

It's for changing a migration while developing it: roll it back, edit it, then `migrate`. Once rolled back it's pending,
so it runs again as the app starts or a running dev server reloads, and before `types`; to drop it for good, delete its
file. `src/tiny/database.ts` keeps its tables' types until `types` is next run. In production, deploy a migration that
undoes it instead, or go back to a [backup](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups).

### types

Migrates the database, then writes the app's own tables' types to `src/tiny/database.ts`. Its `DB` extends the
server's, so `getDatabase()` knows both. Rerun after adding migrations. Then it formats the app, as `generate` does.

### user

Adds a user to the development database, an admin, or with `--role` another of the app's roles, from
`src/tiny/roles.ts`. Without an email, it asks for one, and for the role. Without `--password`, it makes one up and says
it.

```sh
npx tiny user agent@example.com                  # an admin
npx tiny user editor@example.com --role editor
npx tiny user me@example.com --role admin        # already a user: makes them an admin
```

If the email is a user's already, it changes their role, their password, or both, to those given. It doesn't call
`onSignedUp`, so nobody is sent a welcome email.

The app's first user is always an admin, here as when they sign up themselves: it refuses to add one with another role
first. Once there is one, whoever signs up is a visitor, until you run this with their email and `--role admin`.

It's for development: a production build doesn't offer it.

### check

Checks the app, with its own scripts from `package.json`, as `sv create` names them: `format`, `check` (its types),
`lint` and `build`. It runs them all, even if one fails, says so of any the app doesn't have, and fails if any did. What
`format` and `build` say, which is long, is shown only if they fail.

It replaces `build`. Where `CI` is set, it doesn't format, and `lint` fails on what isn't formatted, if it checks that.

### db

Opens `.tiny/database.sqlite` in [litecli](https://litecli.com), if it's installed. Else it says how to
install it, and runs `uvx litecli`, which downloads litecli on first use rather than installing it, if there's
[uv](https://docs.astral.sh/uv/), or else `sqlite3`.

### s3

Opens the app's folder in the bucket, where `backup` puts its backups, in [rclone](https://rclone.org)'s browser,
`rclone ncdu`. It uses the bucket, and the key, that the `S3_…`
[variables](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings) set, in the environment or in
`.env`, and none of rclone's own config. If rclone isn't installed, it says how to get it, such as with
`brew install rclone` on a Mac. It's for development: the Docker image doesn't have rclone, so a production build
doesn't offer this.

`?` shows its keys. `d` deletes a file or folder, once you confirm: one in `files` may be in many backups, which can't be
restored without it.

`--all` opens the whole bucket instead, to look into other instances' folders too, such as production's. The key has to
be able to list all of it.

### backup

Backs `.tiny` up to the app's folder in an S3-compatible bucket: a copy of the database, and the files that aren't there
yet (see [Backups to S3](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups-to-s3)). The bucket is in
the environment, `S3_ENDPOINT` and the [others](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings),
or in dev in `.env`. In production, the app's `backup` job does the same on a schedule; this is for dev, or for making
one now, such as before a risky deploy.

It deletes none, as how long they're kept is the job's to say. For an app without that job, `--keep-days 30` deletes
those older than 30 days, once the new one is made, and the files only they had.

If the folder has another instance's backups, it asks first (or takes `--yes`): this data becomes the latest there.

It always backs up to `S3_PREFIX`, the app's own folder. To move data to another instance, back up here, then run
[`tiny restore --from <prefix>`](#restore) there, with this one's `S3_PREFIX`: see [Moving data between
instances](https://github.com/ampatspell/tiny/blob/main/server/README.md#moving-data-between-instances).

### restore

Replaces the app's data with a backup from its folder in the bucket (see
[Restoring](https://github.com/ampatspell/tiny/blob/main/server/README.md#restoring)). It lists the backups, says how
many users and files the current data and the one you pick have, and asks before it goes on. It downloads the backup
beside the current data and checks it; the app swaps it in as it next starts, within a day. In a production build it
asks whether to restart the app now. In dev, restart the dev server.

```sh
npx tiny restore                      # pick a backup
npx tiny restore 20261215030000123    # this one
npx tiny restore --from portfolio     # from another instance's folder, such as production's
npx tiny restore --undo               # put back what the last restore replaced
```

With `--yes` it asks nothing: it takes the latest backup, if none is named, and restarts a production app.

`--from` takes the other instance's `S3_PREFIX`, in the same bucket, and needs a key that can read it: see [Moving data
between instances](https://github.com/ampatspell/tiny/blob/main/server/README.md#moving-data-between-instances).

[Jobs](https://github.com/ampatspell/tiny/blob/main/backend/docs/jobs.md) that hadn't ended in what's restored, such as
emails still to be sent, only run again if they're started by hand, in the admin: they may have been done since.

What a restore replaces is kept for a week, or until the next one. `--undo` swaps it back, and can itself be undone.

### purge

Deletes `.tiny/`, the database and its backups included, once you confirm (or with `--yes`). The migrations run from the
start when the app starts again.

### In a production build

Where the app has its `build` and `.tiny` but not its source (`src` and a Vite config), as in the Docker image, `tiny`
offers only the commands that don't load the app through Vite: `db`, `backup` and `restore`, for the `.tiny` in the
working directory.

## Adding a command

Commands are in [src/commands](https://github.com/ampatspell/tiny/blob/main/cli/src/commands/index.ts), in menu order.
Each has a `hint` (for the menu and `--help`), optional `args` and `description`, `build: true` if it runs in a
production build, and `run(args, context)`. The options it takes are named in `options`, from those in
[src/args.ts](https://github.com/ampatspell/tiny/blob/main/cli/src/args.ts), and `positionals` is how many other
arguments it takes at most: anything else is refused before it runs. A group has a `hint`, an optional `description` and
its `commands`.

`generate`'s commands are generators, in
[src/commands/generate](https://github.com/ampatspell/tiny/blob/main/cli/src/commands/generate/index.ts): each a `hint`,
a `description`, the `name` it asks for if it takes one, `overwrites: true` if it takes `--overwrite`, and
`run({ workspace, name })`, which writes into the app through the workspace: `copy(template, name)` copies a template's
files, and `file(path, edit)` edits one of the app's (an sv-utils transform, or `(content) => string | false`). A
resource is `resource(template, { hint, about, placeholder, thumbnails })`, a folder in
[templates](https://github.com/ampatspell/tiny/tree/main/cli/templates) with its `files` and `resources.ts`.

## Development

```sh
npm run build   # tsc
npm run watch   # tsc --watch
npm run check
```
