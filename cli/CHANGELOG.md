# @ampatspell/tiny-cli

## 0.31.0

### Minor Changes

- 0b393f7: `tiny generate daily [name]` adds a daily resource, a photo a day, made from the playground's `daily`: its migration,
  queries, commands, editor and sidebar item, its public page in `src/routes/<name>/+page.svelte`, and its entry in
  `resources.ts`. A resource the CLI registers brings along the imports its entry uses, and the thumbnails check no
  longer misses a quoted name, such as `'400x400':`
- fd4bbf9: `tiny generate`'s resources (`single`, `list` and `daily`) are listed in the playground's `generate.json`, loaded from
  GitHub when they're asked for, so a new one reaches the CLI without a release. `migration` stays the CLI's own, first,
  and runs without loading it; offline, it's the only one offered. A group's `load` adds commands after its own
- 5ea3f52: A resource the CLI adds from the playground, by `tiny generate single`, `tiny generate list` or a scaffold, is registered
  without the playground's `isHidden`, so it shows in the sidebar
- ebfc702: A `tiny` installed elsewhere, such as globally, runs the app's own CLI: the one its `@ampatspell/tiny` installs
- cc6b630: Split `virtual:tiny/server` into `virtual:tiny/migrations` and `virtual:tiny/logging`, with the server's thumbnails in
  `virtual:tiny/thumbnails`; release the CLI and the Vite plugin together

### Patch Changes

- Updated dependencies [ea1cb8b]
- Updated dependencies [e07d308]
  - @ampatspell/tiny-server@0.31.0

## 0.30.0

### Minor Changes

- 81ebeb1: `tiny db` opens litecli itself when it's installed, before `uvx litecli`, and runs in a production build (`build` and `.tiny`, no source), where `tiny` offers only it
- 11562f5: `tiny scaffolds docker`: the `docker` generator names the service in `docker-compose.yml`, copied from the playground, after the app

### Patch Changes

- @ampatspell/tiny-server@0.30.0

## 0.29.0

### Minor Changes

- 84e32f3: `tiny` runs only in a tiny app's folder, one whose `package.json` depends on `@ampatspell/tiny`: anywhere else it stops
  before doing anything, so it no longer writes a migration or a resource into a folder that isn't an app's.
- 84e32f3: `tiny generate list [name]` adds a list resource, as `tiny generate single` adds a single one: the playground's new
  `list`, each `list` replaced by the name, with its migration, its queries, commands, editor and page in
  `src/tiny/resources/<name>/`, and its entry in `src/tiny/resources.ts`. Then it migrates and writes the types.
- d2691f8: `tiny generate single [name]` adds a single resource: the playground's `single`, each `single` replaced by the name,
  with its migration, its query, command, editor and page in `src/tiny/resources/<name>/`, and its entry in
  `src/tiny/resources.ts`. Then it migrates and writes the types.
- d2691f8: `tiny migration` is now `tiny generate migration`: `tiny generate` is a group of commands that add files to the app,
  picked from a menu of their own, with `tiny generate --help` listing them.
- 615c235: The index page's scaffold is `message`, not `messages`: `tiny scaffolds message` adds a `message` resource, with its
  `message` table, in `src/tiny/resources/message/`.
- 26bc762: A resource scaffold's editor is named after its resource, not `editor.svelte.ts`: `tiny scaffolds galleries` adds
  `src/tiny/resources/galleries/galleries.svelte.ts`, and likewise `message` and `users`.

### Patch Changes

- @ampatspell/tiny-server@0.29.0

## 0.28.0

### Patch Changes

- @ampatspell/tiny-server@0.28.0

## 0.27.0

### Minor Changes

- 9f7fb4d: The server's services take their types from what creates them: `UsersService`, `AuthService`, `DatabaseService` and
  `FilesService` are `ReturnType` of `createUsers()`, `createAuth()`, `createDatabase()` and `createFiles()`, and
  `TinyServer` of `createTinyServer()`, as are the backend's `ThumbnailsDefinition` and `RolesDefinition`. Interfaces
  that aren't merged into are types. A migration `tiny migration` adds is an arrow, `export const up = async (db) => {}`.

### Patch Changes

- Updated dependencies [9f7fb4d]
  - @ampatspell/tiny-server@0.27.0

## 0.26.0

### Patch Changes

- @ampatspell/tiny-server@0.26.0

## 0.25.0

### Minor Changes

- 2cce479: `tiny scaffolds bootstrap` denies the install scripts of better-sqlite3, @parcel/watcher and fsevents in the app's
  `allowScripts`, so npm doesn't warn of them: each ships its native binary prebuilt.

### Patch Changes

- @ampatspell/tiny-server@0.25.0

## 0.24.3

### Patch Changes

- @ampatspell/tiny-server@0.24.3

## 0.24.2

### Patch Changes

- 3105096: Load scaffolds from the latest commit on `main`, rather than the branch, so they're current right after a push instead of up to 5 minutes later from GitHub's cache
- @ampatspell/tiny-server@0.24.2

## 0.24.1

### Patch Changes

- @ampatspell/tiny-server@0.24.1

## 0.24.0

### Minor Changes

- ab1a8de: `tiny scaffolds bootstrap` installs `@sveltejs/adapter-node` with npm, and uninstalls `@sveltejs/adapter-auto`
- `tiny scaffolds bootstrap` also installs `sass-embedded`, for the layout's `global.scss`

### Patch Changes

- @ampatspell/tiny-server@0.24.0

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite

### Patch Changes

- Updated dependencies [2fb9c05]
  - @ampatspell/tiny-server@0.23.0
