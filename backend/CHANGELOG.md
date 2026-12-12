# @ampatspell/tiny

## 0.31.0

### Minor Changes

- ea1cb8b: `files.attach(rows, 'fileId', variants)` gives each file only `variants` (`Tiny.Thumbnail`s), so a page needn't give out originals or large thumbnails.
- 1f63409: Add the `tabler--code` icon
- e4b701a: `createClock()` in `@ampatspell/tiny/utils/time`: a clock that reruns what reads it every second, or every `interval`
  milliseconds, from the next whole second on
- d5b835c: `getCurrentUser` is a plain query, not a live one: a user changed or deleted elsewhere shows once it is refreshed or the page is loaded again
- cf42226: A resource's `isHidden: true` leaves it out of the sidebar; its screens still open by URL. `resources/registry` exports
  `visibleResources`, the resources the sidebar shows.
- e07d308: Lazy thumbnails: a thumbnail with `lazy: true` and a `plan` is made when it's first read instead of when an image is
  saved. Its variant has its planned content type and dimensions from the start, and a `size` of `null` until it's made.
  `inside()` plans what it makes, and `lazy(inside(2048, 2048))` makes it lazy. `file_variants.size` is now nullable.
- 7ceed05: A resource editor's optional `add`, an `Action` whose `action` adds a new item and returns its id, adds it at once from
  the "Add new" button, without the floater, and opens its screen; the button follows its `isDisabled` and `isHidden`
- cc6b630: Split `virtual:tiny/server` into `virtual:tiny/migrations` and `virtual:tiny/logging`, with the server's thumbnails in
  `virtual:tiny/thumbnails`; release the CLI and the Vite plugin together

### Patch Changes

- Updated dependencies [ea1cb8b]
- Updated dependencies [0b393f7]
- Updated dependencies [fd4bbf9]
- Updated dependencies [5ea3f52]
- Updated dependencies [e07d308]
- Updated dependencies [ebfc702]
- Updated dependencies [cc6b630]
  - @ampatspell/tiny-server@0.31.0
  - @ampatspell/tiny-cli@0.31.0
  - @ampatspell/tiny-vite@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [81ebeb1]
- Updated dependencies [11562f5]
  - @ampatspell/tiny-cli@0.30.0
  - @ampatspell/tiny-server@0.30.0
  - @ampatspell/tiny-vite@0.30.0

## 0.29.0

### Minor Changes

- 6fc9b20: `useCurrentUser()`, from `@ampatspell/tiny/auth/utils.svelte`, gives a component inside the guard the signed-in user
  (`current`), and `signIn` and `signOut` that keep its busy context busy (`isBusy`). `hello.svelte` sets it, with
  `setCurrentUser()`, and the guard reads the user from it: `Guard`'s options no longer take `current`. `guard.svelte` no
  longer takes a `validate` prop: it reads the app's `src/tiny/validate.ts` itself, or the backend's default.
- ec72181: The backend's navigation has a Dashboard item, after Public, that opens `/_admin`. Its icon is exported from
  `@ampatspell/tiny/icons/tabler--layout-dashboard.svelte`.
- 6fc9b20: The admin's Dashboard is a page, with the signed-in user's email and role at its header's top right, beside a power
  button that signs out. The button is exported from `@ampatspell/tiny/auth/button/sign-out.svelte`, its icon from
  `@ampatspell/tiny/icons/tabler--power.svelte`.
- 96eda8f: A list resource's `list.component` is now `list.item`, either `{ component }` or `{ fn }`: `fn` takes the item and
  returns the `label` and optional `description` its sidebar row shows, with no component of its own. An app that sets
  `list: { component: Item }` now sets `list: { item: { component: Item } }`.

### Patch Changes

- Updated dependencies [84e32f3]
- Updated dependencies [84e32f3]
- Updated dependencies [d2691f8]
- Updated dependencies [d2691f8]
- Updated dependencies [615c235]
- Updated dependencies [26bc762]
  - @ampatspell/tiny-cli@0.29.0
  - @ampatspell/tiny-server@0.29.0
  - @ampatspell/tiny-vite@0.29.0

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
