# @ampatspell/tiny-vite

## 0.32.0

### Minor Changes

- 1a978af: An emails resource: `emails()` from `@ampatspell/tiny/resources/defined/emails/emails`, added to the app's
  `defineResources` (`emails: emails()`), lists the app's emails in the admin, each rendered with its `sample`. It takes a
  resource's options. In dev, an edit to an email or
  to `src/tiny/emails.ts` refreshes the browser's queries: tiny's Vite plugin sends `tiny:emails`, as the emails are only
  loaded on the server.
- 4d5c0de: Emails from Svelte components: `renderEmail(component, props)` from `@ampatspell/tiny/server` renders one to its subject
  (its `<title>`), its HTML with the CSS inlined and its custom properties resolved, and its plain text; `emails` has the
  app's, by name, from `defineEmails()` in `src/tiny/emails.ts`: each its component and `sample`, demo props checked
  against its own, typed once registered (`Tiny.Emails`). Tiny's Vite plugin compiles the components in `src/tiny/emails`
  with `css="injected"`, for their styles to be inlined. `tiny generate bootstrap` adds `vitePreprocess()` to the Vite
  config, which compiles their SCSS, and adds `src/tiny/emails.ts`, a welcome email and their layout, which declares the
  emails' colors and fonts.

## 0.31.0

### Minor Changes

- cc6b630: Split `virtual:tiny/server` into `virtual:tiny/migrations` and `virtual:tiny/logging`, with the server's thumbnails in
  `virtual:tiny/thumbnails`; release the CLI and the Vite plugin together

## 0.30.0

No changes in this release.

## 0.29.0

No changes in this release.

## 0.28.0

No changes in this release.

## 0.27.0

### Minor Changes

- 9f7fb4d: The server's services take their types from what creates them: `UsersService`, `AuthService`, `DatabaseService` and
  `FilesService` are `ReturnType` of `createUsers()`, `createAuth()`, `createDatabase()` and `createFiles()`, and
  `TinyServer` of `createTinyServer()`, as are the backend's `ThumbnailsDefinition` and `RolesDefinition`. Interfaces
  that aren't merged into are types. A migration `tiny migration` adds is an arrow, `export const up = async (db) => {}`.

## 0.26.0

No changes in this release.

## 0.25.0

No changes in this release.

## 0.24.3

### Patch Changes

- cc85908: Import the backend's lib in its routes with the same `?v=` query as the app's root layout, so a backend installed from
  npm doesn't load two copies of each module (`useGuard` failed with a missing context after signing in)

## 0.24.2

No changes in this release.

## 0.24.1

### Patch Changes

- 4918846: Pre-bundle the backend's browser dependencies, so an app that installs `@ampatspell/tiny` from npm no longer fails on `/_admin` with "deepmerge does not provide an export named 'default'"

## 0.24.0

No changes in this release.

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite
