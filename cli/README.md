# @ampatspell/tiny-cli

The `tiny` command, which apps get as the `tiny` bin of `@ampatspell/tiny`. Run it in an app's directory:

```sh
npx tiny                    # pick a command from a menu
npx tiny <command>          # run one
npx tiny --help             # list the commands
npx tiny <command> --help   # about one command
```

In this repository, run it in the playground with `npm run tiny -w playground`.

## Commands

| Command                   | What it does                                                 |
| ------------------------- | ------------------------------------------------------------ |
| `migration [description]` | Add a migration                                              |
| `migrate`                 | Run pending migrations                                       |
| `types`                   | Generate the app's tables' types into `src/tiny/database.ts` |
| `db`                      | Open the database in litecli, or sqlite3                     |
| `purge [--yes]`           | Delete the app's data (`.tiny/`)                             |
| `scaffolds [name]`        | Add tiny's defaults (`bootstrap`) or a section from GitHub   |

### migration

Adds `src/tiny/migrations/<timestamp>_<description>.ts` (UTC, `YYYYMMDDHHMMSS`), asking for the description if it isn't
given. The new migration's `up` throws until you write it: a dev server runs new migrations as they appear, and an
empty one would be recorded as done.

### migrate

Runs the server's and the app's pending migrations, without starting the app. It loads the migrations through the
app's own Vite config (nothing listens) and opens the same `.tiny/database.sqlite`. Picked from the menu, it also runs
`types`.

### types

Migrates the database, then writes the app's own tables' types to `src/tiny/database.ts`. Its `DB` extends the
server's, so `getDatabase()` knows both. Rerun after adding migrations.

### db

Opens `.tiny/database.sqlite` in [litecli](https://litecli.com) with `uvx litecli`; litecli is downloaded on first use,
not installed. Without `uvx` it uses `sqlite3`; with neither, it asks you to install [uv](https://docs.astral.sh/uv/).

### purge

Deletes `.tiny/`, the database included, once you confirm (or with `--yes`). The migrations run from the start when the
app starts again.

### scaffolds

Adds a ready-made section to the app from the playground in tiny's GitHub repository. Lists those it can add, or takes a
name. The scaffolds are listed in [playground/scaffold.json](../playground/scaffold.json), each of a kind:

- `single` or `list`: a resource. Copies its files (asking before overwriting one), timestamps those in
  `src/tiny/migrations` now, and registers it in `src/tiny/resources.ts`;
- `files`: only copies its files, as a resource's. A file is a path, the same in the playground and the app, or
  `{ "from": …, "to": … }` for one the playground keeps elsewhere;
- `generate`: runs the CLI's `generator` named, which writes or edits a file that isn't copied (`dependencies`,
  `vite`, `imports`, `gitignore`, `readme`, `types`; in [generators](src/commands/scaffolds/generators/index.ts));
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
  they aren't set; and `@sveltejs/adapter-node` if no adapter is, or `@sveltejs/adapter-auto` (`sv create`'s). It warns
  of what it can't check, such as an option set to `false`;
- `package.json`: the `#tiny/*` import of `src/tiny`;
- `.gitignore`: `.tiny`, if the app has a `.gitignore`;
- `src/tiny/thumbnails.ts`, `roles.ts` and `validate.ts`, and `tiny.d.ts`, which registers them with the backend;
  copied from the playground;
- `src/lib/global.scss` and `src/routes/+layout.svelte` (the reset, those styles and fonts), copied from the
  playground;
- `README.md`: about tiny in the app, copied from the playground's `bootstrap/README.md`, then titled with the app's
  name from `package.json` (in place of `{name}`).

Then it runs `migrate` and `types`, which writes `src/tiny/database.ts`.

## Adding a command

Commands are in [src/commands](src/commands/index.ts), in menu order. Each has a `hint` (for the menu and `--help`),
optional `args` and `description`, and `run(args, context)`.

## Development

```sh
npm run build   # tsc
npm run watch   # tsc --watch
npm run check
```
