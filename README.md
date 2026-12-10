# tiny

PocketBase-style backend embedded into a SvelteKit app via a Vite plugin.

```
./
  vite/        @tiny/vite    – Vite plugin: virtual modules, virtual backend routes
  server/      @tiny/server  – server-side core: database (Kysely), auth, … (empty for now)
  cli/         @tiny/cli     – `tiny` command-line tool, runnable from the playground
  backend/     @tiny/backend – backend UI; a runnable SvelteKit app *and* a packaged library
  playground/  playground    – host SvelteKit app with the backend embedded at /_admin
```

## Scripts

```sh
npm install
npm run dev         # build libs, then watch vite + server + cli + backend and run the playground (http://localhost:5173)
npm run dev:backend # backend as a standalone app (http://localhost:5174)
npm run build       # build everything
npm run check       # build libs, then type-check every package (svelte-check / tsc)
npm run format      # prettier --write (format:check to only check)
npm run lint        # eslint (shared root eslint.config.js)
npm run flc         # format, check, lint — also available in each package
```

## How embedding works

- The backend is a regular SvelteKit app. Its pages live under `src/routes/_admin/` (`ssr = false`, the admin UI)
  and what anyone may load under `src/routes/_public/` (`files`, uploads and their variants). Its root
  `+layout.svelte`, `+error.svelte` and `+page.ts` (a redirect to `/_admin`) are the standalone app's only. Route
  ids are the same standalone and embedded, so it links with `resolveBackend('/_admin/(nav)/[resource]', …)` from
  `#lib/paths.js` (plain `resolve()` from `$app/paths`, untyped: a host types it by its own routes).
  `embedded` from `virtual:tiny/backend` (also `@tiny/backend/env`) is `false` / `true`.
- `tiny()` mirrors (by default; `tiny({ backend: false })` opts out of embedding altogether: no mirrored
  routes, layout wrapping or virtual hooks) the backend's `src/routes/_admin` and `src/routes/_public` trees into
  the host as **virtual** files at `src/routes/_admin/` and `src/routes/_public/` — nothing is written to disk. Each
  virtual file wraps
  the real one (`<Component {...props} />`, or `export *` for `.ts`), so SvelteKit sees host-local
  module ids while the code stays in `@tiny/backend`. In dev, backend route files added/removed are
  picked up live. SvelteKit has no route-injection API and discovers routes with `fs`, so
  [routes.ts](vite/src/routes.ts) patches `fs` (only for registered paths)
  to make them visible to Kit's route scan; the plugin's `resolveId`/`load` serve them to Vite.
  This relies on SvelteKit internals: re-test when upgrading Kit.
- `@tiny/backend` ships uncompiled `.svelte` (via `svelte-package`). The plugin marks it
  `ssr.noExternal` and excludes it from `optimizeDeps`, so the host's Vite compiles it.
- The backend imports the plugin's virtual modules: `virtual:tiny/backend` (where it is mounted), and, generated
  from the host app's `src/tiny/` directory, `virtual:tiny/thumbnails` (`thumbnails.ts` → files' `preview`), `virtual:tiny/roles` (`roles.ts` → users' roles),
  `virtual:tiny/validate` (`validate.ts` → who may see which pages) and
  `virtual:tiny/resources` (`resources.ts` → the backend's resources). Each is a module of its own: the app's
  resources and `validate.ts` import the backend's modules, so a module those import can't also import them without a cycle. Extensions are compiled in
  the host build, so they can import the host's `#lib`, stores and styles.
- Backend routes may use [remote functions](https://svelte.dev/docs/kit/remote-functions)
  (e.g. [about.remote.ts](backend/src/routes/about/about.remote.ts)). Kit registers them when
  the server transforms them, so they work embedded too.
- The backend uses `await` in components, and it is compiled with the host's Svelte options, so a
  host must enable both flags (the plugin fails the build with a clear message if either is off):
  `sveltekit({ experimental: { remoteFunctions: true }, compilerOptions: { experimental: { async: true } } })`.
  Boundaries around awaited remote data have no `pending` snippet, so SSR renders the data.
- In production with adapter-node, set `ORIGIN` or commands are rejected as cross-site.
- The plugin adds the backend package's real directory to `server.fs.allow`, so the browser can
  load its modules in dev when the package is linked from a workspace.
- The backend's server side lives in `@tiny/backend/server`: `await createTiny()` resolves to
  `{ handle, handleError, database, users }` (`database.db` is typed with the app's tables). `handle`
  puts the database service on `event.locals.database` (`App.Locals` is typed by `@tiny/backend/server`).
  `handleError` logs unknown errors and invalid remote function arguments with the request that
  failed (not `error()`s or 404s), and leaves the client SvelteKit's defaults. `createTiny()` opens
  the database once: every call resolves to the same one, so server code outside a request gets it
  with `const { database } = await createTiny()`. It is called from `src/hooks.server.ts`:
  - standalone: [backend/src/hooks.server.ts](backend/src/hooks.server.ts);
  - embedded: an app with no `src/hooks.server.{ts,js}` gets a **virtual** one from the plugin
    (`handle` and `handleError` from `await createTiny()`, roughly). An app with its own hooks calls it
    itself, e.g. `export const handle = sequence(tiny.handle, myHandle)` and
    `export const handleError = tiny.handleError`.
    In a remote function (or a `load`, or a `+server.ts` handler), `getDatabase()` and `getFiles()` from
    `@tiny/backend/server` are the request's database (Kysely, typed with the app's tables) and files.
- Files ([server/src/files](server/src/files/index.ts)): the backend uploads a picked file to its `_public/files` route
  before the remote function that saves what has it runs, and passes on its id. A table keeps a file by its id in
  a column that references `files.id` (`references('files.id')`). Files nothing has are deleted by themselves:
  `files.collect()` deletes those no such column holds (only foreign keys count, not ids kept in JSON) that are
  over an hour old, and `files.sweep()` the folders with no file's row; `createTinyServer()` runs both when it
  starts and every hour. So a remote function only deletes or changes its rows, never files, and uploads whose
  save failed go too. `files.attach(rows, 'fileId')` gives each row its `file` (`StoredFile`), in one query.
- `createTiny()` calls `createTinyServer()` from `@tiny/server` with:
  - `directory`: where the database lives, `.tiny` in the working directory (the app's root in
    dev, wherever `node build` runs in production; git-ignored);
  - `migrations`: the app's `src/tiny/migrations/*.ts`, keyed by file name, from the server-only
    `virtual:tiny/server` (`import.meta.glob`, so they are bundled into the build). The server adds
    its own from [server/src/database/migrations](server/src/database/migrations/index.ts) (`users`, for email and
    password sign-in). Migration files are named `<timestamp>_<description>.ts` (UTC,
    `YYYYMMDDHHMMSS`), the server's and the app's alike; ids are Firestore-style, from `createId()`.
    `createTinyServer()` (async) opens the database (`<directory>/database.sqlite`) and runs pending
    migrations, so hooks use top-level `await`; a failed migration stops the server from starting.
  - The plugin keeps `@tiny/server` external in SSR (`ssr.external`): better-sqlite3's native
    binding can't be bundled.
- The database service, [server/src/database](server/src/database/index.ts) (`@tiny/server/database`,
  also exported from `@tiny/server`): `createDatabase<T>()` makes a `DatabaseService<T>` (`db`:
  Kysely over better-sqlite3, a `Kysely<T>`; `T` defaults to the server's `DB`, an app's extends it; the server's and the app's migrations; in memory without
  a `directory`) with `migrate()`, `tables()`, `generateTypes()` (kysely-codegen, programmatically)
  and `close()`; `openDatabase()` creates and migrates. `addMigration(directory, description)` adds
  a migration file; `serverTables()` and `generateServerTypes()` work on an in-memory database with
  only the server's migrations. Services are built on it (`createUsers(database)`), and so are the
  `tiny` commands; `createTinyServer()` resolves to `{ database, users }`.
- `npm run tiny` (in the playground; `tiny` in an app) picks a command from a menu; `tiny <command>`
  runs one directly. `tiny --help` lists the commands, `tiny <command> --help` tells about one. `npm run tiny migrate` runs pending migrations without
  starting the app: it loads `virtual:tiny/server` through the app's own Vite config (nothing
  listens) and opens the same `.tiny` with `openDatabase()`.
- `tiny migration <description>` (or asked for) adds `src/tiny/migrations/<timestamp>_<description>.ts`
  (UTC `YYYYMMDDHHMMSS`). Its `up` throws until written: a dev server runs new migrations as they
  appear, and an empty one would be recorded as done.
- Kysely types: `npm run types -w @tiny/server` writes the server's tables (`generateServerTypes()`)
  into [server/src/database/schema.ts](server/src/database/schema.ts), exported from
  `@tiny/server/database` (and re-exported as `@tiny/backend/database`). Rerun after changing the
  server's migrations.
  `tiny types` in an app migrates `.tiny` and generates only the app's own tables into
  `src/tiny/database.ts`, whose `DB` extends the server's, so `Kysely<DB>` has both. The file
  registers `DB` with `@tiny/backend/server` (`interface Register { db: DB }`), which types
  `createTiny()`'s `database.db`. Rerun after adding migrations.
- `tiny db` opens `.tiny/database.sqlite` in [litecli](https://litecli.com), run with `uvx litecli`
  (litecli is downloaded on first use, not installed). Without `uvx` it falls back to `sqlite3`;
  with neither, it asks you to install [uv](https://docs.astral.sh/uv/).
- `tiny purge` deletes `.tiny` (the database included) once confirmed, or with `--yes`; the
  migrations rerun from the start when the app starts again.
- Logging, for development: `tiny({ logging: true })` (the playground's) logs each database query (its SQL with
  its parameters, how long it took — yellow from 10ms, red from 100ms — and its error) and each file saved, read,
  deleted and swept to the server's console (not migrations' queries: those run are reported by name); `{ database: true }` or `{ files: true }` for one of them. Off by
  default. It reaches `createTiny()` through `virtual:tiny/server` (`createTinyServer({ logging })`); colors follow
  the console (none with `NO_COLOR`, or piped).
- Svelte DevTools, for development: in `vite dev`, `tiny()` adds the [Vite DevTools](https://devtools.vite.dev/) dock
  with [Svelte DevTools](https://www.npmjs.com/package/@sveltejs/vite-devtools-svelte) in it, the Svelte Inspector
  included (hold alt-x, click an element to open its component). The dock's icon starts hidden: shift-alt-d shows it
  (and asks a new browser for the one-time code the dev server prints, which the inspector needs too). Vite won't
  take its `devtools` option from a plugin, so [devtools.ts](vite/src/devtools.ts) adds the dock's plugins as Vite would. An app that sets `devtools` in its
  Vite config gets none of it and sets it up itself; `tiny({ devtools: false })` for none at all. Nothing of it is
  in a build, or in the `tiny` commands.
- Types for the virtual modules: `/// <reference types="@tiny/vite/client" />` in `src/app.d.ts`.

## SvelteKit 3 notes

- No `svelte.config.js`: options go to `sveltekit({ adapter: adapter() })` in `vite.config.ts`.
- `$lib` is replaced by `#lib` (`"imports": { "#lib/*": "./src/lib/*" }` in package.json).
- `tsconfig.json` extends `$app/tsconfig`.
