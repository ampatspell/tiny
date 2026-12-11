# @ampatspell/tiny-cli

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
