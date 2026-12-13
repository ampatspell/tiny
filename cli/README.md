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

| Command                            | What it does                                                 |
| ---------------------------------- | ------------------------------------------------------------ |
| `generate migration [description]` | Add a migration                                              |
| `generate email [name]`            | Add an email                                                 |
| `generate single [name]`           | Add a single resource                                        |
| `generate list [name]`             | Add a list resource                                          |
| `generate daily [name]`            | Add a daily resource: a photo a day, with its public page    |
| `migrate`                          | Run pending migrations                                       |
| `types`                            | Generate the app's tables' types into `src/tiny/database.ts` |
| `db`                               | Open the database in litecli, or sqlite3                     |
| `purge [--yes]`                    | Delete the app's data (`.tiny/`)                             |
| `scaffolds [name]`                 | Add tiny's defaults (`bootstrap`) or a section from GitHub   |

### generate

Adds a migration, an email or a resource to the app. `migration` and `email` are the CLI's own; the resources are listed in
[playground/src/generate.json](../playground/src/generate.json), loaded from tiny's GitHub repository when they're asked for
(the menu, `--help`, or one named), so a new one reaches every CLI that can read it once it's on `main`. Each, by the
name of the playground's resource it's made from, has:

- `hint`, shown in the menu and `--help`, and `description`, lines for its `--help`, before the files it writes;
- `kind`: `single` or `list`, what makes its entry;
- `migration`: the timestamp of the playground's `<timestamp>_create_<name>.ts`;
- `placeholder`: the name suggested when asking for one;
- `icon`: the icon it's registered with, as `resources.ts` imports it;
- `files`, `routes` and `thumbnails` (optional): its files besides `<name>.remote.ts`, `<name>.svelte.ts` and
  `page.svelte`, in `src/tiny/resources/<name>/`; its frontend's files, renamed as its own; and the thumbnails it uses.

One this CLI can't read, such as one of a kind a later CLI added, is skipped with a warning. Offline, only
`migration` and `email` are offered. Its commands:

#### generate migration

Adds `src/tiny/migrations/<timestamp>_<description>.ts` (UTC, `YYYYMMDDHHMMSS`), asking for the description if it isn't
given. The new migration's `up` throws until you write it: a dev server runs new migrations as they appear, and an
empty one would be recorded as done.

#### generate email

Adds an email, named as given or asked for: lower case letters and digits, such as `invite`. Writes
`src/tiny/emails/<name>.svelte`, a greeting in the emails' `layout.svelte` with a `name` prop, and defines it in
`src/tiny/emails.ts`, `<name>: email({ component, sample: { name: 'Zeeba' } })`, creating it if the app has none.
Write its subject, content and props from there. It warns if the app has no `layout.svelte`, which
`tiny scaffolds bootstrap` copies.

#### generate single

Adds a single resource, one row edited in the admin, named as given or asked for: lower case letters and digits, such
as `about`. It's made from the playground's `single` resource, loaded from tiny's GitHub repository, with each `single`
in its files and their names replaced by the name (and `Single` by `About`). It adds:

- `src/tiny/migrations/<timestamp>_create_<name>.ts`, timestamped now: its table, with only an `id`;
- `src/tiny/resources/<name>/`: `<name>.remote.ts` (its query, which inserts the row the first time, and its save
  command), `<name>.svelte.ts` (its editor, with no fields yet) and `page.svelte` (its editor's page, a placeholder);
- its entry in `src/tiny/resources.ts`, without the `isHidden: true` that keeps the template out of the playground's
  sidebar.

Then it migrates and writes the types, as `types`. It stops before writing anything if the app already registers the
name, has its folder, or has a migration that creates its table.

#### generate list

Adds a list resource, rows added, edited and deleted in the admin, as `generate single` adds a single one: made from the
playground's `list` resource, with each `list` in its files and their names replaced by the name, such as `posts` (and
`List` by `Posts`: `getPosts`, `getPostsItem`, `PostsItemEdit`). Its `<name>.remote.ts` has its items' query (for the
sidebar, which shows each item's `id`), an item's query, and its create, save and delete commands. In `resources.ts`
only its name and what it imports are renamed: `list(…)` and its `list` option stay.

#### generate daily

Adds a list of photos, one a day, each numbered, dated and captioned, as `generate list` adds a list: made from the
playground's `daily` resource, with each `daily` replaced by the name, such as `journal` (and `Daily` by `Journal`). On top
of a list's files it adds `item.svelte`, its items in the sidebar, and its public page, `src/routes/<name>/+page.svelte`,
registered as the resource's `frontend`. Its editor's "Add new" adds the oldest of the last 7 days that has no item yet,
at once; `START` and `TIME_ZONE` in `<name>.svelte.ts` say from which day and in whose today. It uses the `400x400` and
`2048x2048` thumbnails, and warns if the app's `src/tiny/thumbnails.ts` doesn't define them. It stops before writing
anything if the app already has its route, as for the resource's own files.

### migrate

Runs the server's and the app's pending migrations, without starting the app. It loads the migrations through the
app's own Vite config (nothing listens) and opens the same `.tiny/database.sqlite`. Picked from the menu, it also runs
`types`.

### types

Migrates the database, then writes the app's own tables' types to `src/tiny/database.ts`. Its `DB` extends the
server's, so `getDatabase()` knows both. Rerun after adding migrations.

### db

Opens `.tiny/database.sqlite` in [litecli](https://litecli.com), if it's installed. Else it runs `uvx litecli`, which
downloads litecli on first use rather than installing it; without `uvx` it uses `sqlite3`; with none, it asks you to
install litecli or [uv](https://docs.astral.sh/uv/).

### In a production build

Where the app has its `build` and `.tiny` but not its source (`src` and a Vite config), as in the Docker image, `tiny`
offers only the commands that don't load the app through Vite: `db`, which opens `.tiny/database.sqlite` in the
working directory.

### purge

Deletes `.tiny/`, the database included, once you confirm (or with `--yes`). The migrations run from the start when the
app starts again.

### scaffolds

Adds a ready-made section to the app from the playground in tiny's GitHub repository. Lists those it can add, or takes a
name. The scaffolds are listed in [playground/src/scaffold.json](../playground/src/scaffold.json), each of a kind:

- `single` or `list`: a resource. Copies its files (asking before overwriting one), timestamps those in
  `src/tiny/migrations` now, and registers it in `src/tiny/resources.ts` (without the playground's `isHidden`): its
  entry in the playground's `defineResources` object, by the scaffold's name: `name: list({ … })`, `name: single({ … })`
  or a resource the backend defines, such as `emails: emails()`. `list` or `single` is imported with `defineResources`
  if the entry uses it;
- `files`: only copies its files, as a resource's. A file is a path, the same in the playground and the app, or
  `{ "from": …, "to": … }` for one the playground keeps elsewhere;
- `generate`: runs the CLI's `generator` named, which writes or edits a file that isn't copied (`dependencies`,
  `vite`, `imports`, `gitignore`, `readme`, `types`, `docker`; in [generators](src/commands/scaffolds/generators/index.ts));
- `compound`: its `scaffolds`, nested by name, in order.

If it added migrations, it then migrates and writes the types (unless it ran the `types` generator). It warns of
thumbnails a section uses that the app doesn't have.

#### bootstrap

`tiny scaffolds bootstrap` adds tiny's defaults, a compound scaffold, in order. It adds what the app doesn't have yet,
and rewrites the generated files:

- `package.json`: `@sveltejs/adapter-node` and `sass-embedded` installed with npm as dev dependencies, those the app
  doesn't depend on, and `@sveltejs/adapter-auto` (`sv create`'s) uninstalled if it does; and in `allowScripts`, the
  install scripts of `better-sqlite3`, `@parcel/watcher` and `fsevents` denied, those it has no entry for, as each
  ships its binary prebuilt;
- `vite.config`: `tiny()` in its plugins, and in `sveltekit({ … })` remote functions and `await` in components, if
  they aren't set; `vitePreprocess()` if nothing preprocesses, which emails' SCSS needs; and `@sveltejs/adapter-node`
  if no adapter is, or `@sveltejs/adapter-auto` (`sv create`'s). It warns of what it can't check, such as an option set
  to `false`;
- `package.json`: the `#tiny/*` import of `src/tiny`;
- `.gitignore`: `.tiny`, if the app has a `.gitignore`;
- `src/tiny/thumbnails.ts`, `roles.ts` and `validate.ts`, and `tiny.d.ts`, which registers them with the backend;
  copied from the playground;
- `src/tiny/emails.ts`, with the playground's welcome email and the emails' `layout.svelte`, copied from the
  playground;
- `src/lib/global.scss` and `src/routes/+layout.svelte` (the reset, those styles and fonts), copied from the
  playground;
- `README.md`: about tiny in the app, copied from the playground's `templates/README.md`, then titled with the app's
  name from `package.json` (in place of `{name}`).

Then it runs `migrate` and `types`, which writes `src/tiny/database.ts`.

#### docker

`tiny scaffolds docker` adds what builds the app into a Docker image and runs it:

- `Dockerfile` and `docker-compose.yml`, copied from the playground's `templates`, and its `.dockerignore`. The image
  installs the app's dependencies with `npm ci`, so the app needs a `package-lock.json`, builds it, and serves `build`
  with node on port 3000. `.tiny` (the database, the signing secret and files) is a volume. `npx tiny db`
  in the container's terminal opens the database in litecli;
- in `docker-compose.yml`, the service named after the app, from its `package.json` name (without its scope), in place
  of `playground`.

Set `ORIGIN`, the app's URL, in the service's `environment`, and publish its port (`ports: ['3000:3000']`) or put it
behind a proxy.

## Adding a command

Commands are in [src/commands](src/commands/index.ts), in menu order. Each has a `hint` (for the menu and `--help`),
optional `args` and `description`, `build: true` if it runs in a production build, and `run(args, context)`. A group
has a `hint`, an optional `description`, `commands` of its own, such as `generate`'s in
[src/commands/generate](src/commands/generate/index.ts), and an optional `load` for the rest, listed after them
(`generate`'s from `generate.json`). Its own run without loading the rest.

## Development

```sh
npm run build   # tsc
npm run watch   # tsc --watch
npm run check
```
