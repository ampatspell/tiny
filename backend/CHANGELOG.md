# @ampatspell/tiny

## 0.28.0

### Minor Changes

- df7c00f: A small form widens to the full width on a narrow screen by following `compact` from `@ampatspell/tiny/media-queries`,
  not a CSS `@media` query of its own. Rendered on the server, it shows its narrow width until the page hydrates.
- 515f202: `compact`, the narrow-screen `MediaQuery` below which a split view's sidebar opens from a kebab button, is exported from
  `@ampatspell/tiny/media-queries`.
- f7dac83: `@ampatspell/tiny/sidebar/model.svelte` is now `@ampatspell/tiny/sidebar/context.svelte`, and its sidebars' context is
  made with Svelte's `createContext`. `useSidebars()` throws outside the backend instead of returning `undefined`.

### Patch Changes

- @ampatspell/tiny-cli@0.28.0
  - @ampatspell/tiny-server@0.28.0
  - @ampatspell/tiny-vite@0.28.0

## 0.27.0

### Minor Changes

- 63fef60: The backend's preview stops widening where the backend beside it would have too little room, and a window too narrow
  for it closes it: widening the window again doesn't reopen it.
- 9f7fb4d: The server's services take their types from what creates them: `UsersService`, `AuthService`, `DatabaseService` and
  `FilesService` are `ReturnType` of `createUsers()`, `createAuth()`, `createDatabase()` and `createFiles()`, and
  `TinyServer` of `createTinyServer()`, as are the backend's `ThumbnailsDefinition` and `RolesDefinition`. Interfaces
  that aren't merged into are types. A migration `tiny migration` adds is an arrow, `export const up = async (db) => {}`.

### Patch Changes

- Updated dependencies [9f7fb4d]
  - @ampatspell/tiny-server@0.27.0
  - @ampatspell/tiny-cli@0.27.0
  - @ampatspell/tiny-vite@0.27.0

## 0.26.0

### Minor Changes

- 741f4ca: The preview follows the backend to the public page of what it shows (an editor's or a resource's `frontend`), opens
  there, and can be told to stop following from its header.
- 95d2fac: The backend's preview has a header with back, forward and reload buttons, and an address bar that follows the site's
  URL and goes to one typed in on the same origin.

### Patch Changes

- @ampatspell/tiny-cli@0.26.0
  - @ampatspell/tiny-server@0.26.0
  - @ampatspell/tiny-vite@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [2cce479]
  - @ampatspell/tiny-cli@0.25.0
  - @ampatspell/tiny-server@0.25.0
  - @ampatspell/tiny-vite@0.25.0

## 0.24.3

### Patch Changes

- Updated dependencies [cc85908]
  - @ampatspell/tiny-vite@0.24.3
  - @ampatspell/tiny-cli@0.24.3
  - @ampatspell/tiny-server@0.24.3

## 0.24.2

### Patch Changes

- Updated dependencies [3105096]
  - @ampatspell/tiny-cli@0.24.2
  - @ampatspell/tiny-server@0.24.2
  - @ampatspell/tiny-vite@0.24.2

## 0.24.1

### Patch Changes

- Updated dependencies [4918846]
  - @ampatspell/tiny-vite@0.24.1
  - @ampatspell/tiny-cli@0.24.1
  - @ampatspell/tiny-server@0.24.1

## 0.24.0

### Patch Changes

- Updated dependencies [ab1a8de]
  - @ampatspell/tiny-cli@0.24.0
  - @ampatspell/tiny-server@0.24.0
  - @ampatspell/tiny-vite@0.24.0

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite

### Patch Changes

- Updated dependencies [2fb9c05]
  - @ampatspell/tiny-cli@0.23.0
  - @ampatspell/tiny-server@0.23.0
  - @ampatspell/tiny-vite@0.23.0
