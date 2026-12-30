# @ampatspell/tiny-vite

## 0.53.0

### Minor Changes

- 2caf892: Each message tiny logs on the server starts with the time: the local time with its offset, `2026-12-29 15:29:04+02:00 [tiny] …`, or without one the time in the app's time zone set with `tiny({ timezone: 'Europe/Riga' })` in the Vite config. In dev, the local time has no offset either. With a time zone that doesn't exist, the app doesn't build, or start in dev.
- 2caf892: An object as `logging`, in `tiny()` and `createTinyServer()`, logs all but what's `false` in it: `{ database: false }` leaves out the queries. In dev, SvelteKit's own lines for requests only show with `logging: false`.
- f85a285: The package comes with its `CHANGELOG.md`.

## 0.52.0

### Minor Changes

- 12665f0: An app can set tiny's colors, the admin's and those its own pages use, for light and for dark, in an optional `src/tiny/theme.ts`: `export default defineTheme(() => ({ light: { colors: { 'accent-color': '#f29718' } }, dark: { colors: { 'background-color': '#242936' } } }))`, from `@ampatspell/tiny/theme`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own, which `defaultTheme()`, or `defaultLight()` and `defaultDark()`, give, and `defaultLightColors` and `defaultDarkColors` have, all of them.

  `dark: null` turns the dark one off, and `light: null` the light one: the admin is always the other then, and the dashboard has no switch.

  The admin's highlighted code is in Shiki's `ayu-light` and `nord`, or two others of its themes, a theme's `highlight`: `light: { highlight: 'github-light' }`. An app's pages have the light one, and those in `tiny.svelte` both, as the admin. A variant of markdown can have another `highlight`: tiny has no theme of its own anymore.

  An app can set tiny's font and text sizes there too, for light and dark both: `font: { 'font-family': …, 'font-size': '16px' }`, with `load` for the Google Fonts to load, in place of Ubuntu Mono, or `false` for none.

  All of them are tiny's design tokens (`--tiny-color`, `--tiny-border-color`, `--tiny-font-size`, …), now on every page of an app, for its pages to look as the admin does, or to use its components, such as `button/button.svelte`. They are in a `<style>` in the page's head, which a Content Security Policy has to allow. An app can change one for its pages only, on `:root`: the admin keeps its own.

  Tiny's own colors are those of Ayu Light in light, on a white page, and of One Monokai, a theme of VS Code's, in the dark, except the accent, which is the same in both. The navigation is light too, in light.

- 5baac3f: The admin has dark colors, and follows the system's. A switch in the dashboard's header picks light or dark instead, for that browser, in a cookie, `tiny-color-scheme`, so that the server renders an app's pages in `tiny.svelte` with it too, unless the app's theme has only one. Its text is `--tiny-color` everywhere, a little lighter than the black it was. An app's pages have the dark colors too if they set a `color-scheme` on `:root`: without one they're light.

  Most tokens derive from a few others: changing `--tiny-color` or `--tiny-background-color`, for one, changes the borders and the faded text with it. A regular button and a tooltip have tokens of their own, `--tiny-button-background-color`, `--tiny-tooltip-background-color`, …: in the dark they are a little lighter than the page. A checked checkbox and a calendar's selected day are too, with `--tiny-checked-background-color`. So are inputs, and what looks like one, such as a dropdown: `--tiny-input-background-color`. A popup's is `--tiny-card-background-color`.

- 155151c: `dedent` is exported from `@ampatspell/tiny/utils/string`, for the server and the browser: a tag for template literals, [dedent](https://github.com/dmnd/dedent)'s, that takes off the indentation their lines share.
- faa9d5b: `tiny()` logs everything the server does by default, as with `logging: true`: queries with their values, file operations, events and requests, in dev and in production. `logging: false` turns it off, and `logging: { http: true }`, for one, logs only requests.
- 3befd85: Markdown has variants, each with its own components, highlighted code and theme: `defineMarkdown(() => ({ default: markdown({ components, highlight, theme }), docs: markdown({ … }) }))`, rendered with `<Markdown {source} variant="docs" />` or parsed with `parse(source, { variant: 'docs' })`. An option a variant doesn't have is the `default` one's. `theme` is a Svelte component that the markdown renders inside, as its `children`, for styles over the app's `.markdown` ones. A markdown field takes a `variant`, whose components its Preview renders; the admin's styles and highlighting are the same in each.

  They replace highlight themes by name: `highlight.themes`, the `highlight` prop and `Tiny.MarkdownHighlight` are gone. The admin's code is always in the admin's themes.

- 80cbbc1: Editors show docs for the props of the carousel and the grid, and for `SignInOptions`, `TinyOptions` and `tiny()`.
- c36f469: `@ampatspell/tiny/env` is gone, and `virtual:tiny/backend` with it: its `embedded` was always `true` in an app.

## 0.51.0

### Minor Changes

- 76f629a: Markdown highlights fenced code with [Shiki](https://shiki.style), by default in tiny's own theme, with the colors of [ember-cli-zuglet's website](https://ember-cli-zuglet.web.app). `highlight` in `defineMarkdown()` sets the default theme and others by name, one of Shiki's or the app's own as JSON, and `false` leaves code plain, everywhere or for a name; `backend`, the admin's, is the default unless `themes` names it. A language loads the first time a block names it, and what fails to load leaves its blocks plain. A code block has a border, in `--markdown-border-color`, so a white theme's blocks show on a white page.

  What changes for an app:

  - Fenced code is highlighted unless `highlight: false`, for the app's pages too.
  - `defineMarkdown()` takes an object: `defineMarkdown({ components: { … } })` instead of a function giving the components, with `highlight: { theme: 'github-light', themes: { docs: 'nord' } }` beside them.
  - `parse` is async: `const { tree, error } = await parse(source, { highlight: 'docs' })`. `markdown.svelte` takes `highlight`, the name of a theme.
  - `src/tiny/tiny.d.ts` registers `markdown: typeof import('./markdown').default`, for `Tiny.MarkdownHighlight`, the themes' names: run `tiny generate bootstrap` to copy it again.

- 7b004fa: Markdown has GitHub's tables: a delimiter row aligns their columns (`:--`, `:-:`, `--:`), and their cells take inline markdown and inline components. `markdown.scss` styles them with borders in `--markdown-border-color`, their corners rounded as a code block's, and a table wider than its column scrolls sideways.

## 0.50.0

### Minor Changes

- 6fd63f4: Errors thrown only in packages, such as in one of the backend's remote functions, are logged and given to `onError` with their stack, in dev and in production: SvelteKit trimmed it to the app's own code, which left only the message.

## 0.49.0

No changes in this release.

## 0.48.0

No changes in this release.

## 0.47.0

No changes in this release.

## 0.46.0

No changes in this release.

## 0.45.0

No changes in this release.

## 0.44.0

No changes in this release.

## 0.43.0

### Minor Changes

- bc7daf2: Tiny no longer warns of remote functions anyone can call, or of pages whose queries reject some who may see them, and `tiny check` no longer fails on that: it got ordinary code wrong too often. A remote function still has to assert who calls it, with `await assertRole('admin')`, and nothing checks that it does.

  `@public` and `@guarded` in the comments above them no longer mean anything, and can be taken out.

- 057a46c: What a user's email and new password can be is the same wherever they're set: the forms, `signUp`, `tiny user`, and `addUser` and `updateUser`. Users there already stay as they are.

  - A new password can't start or end with whitespace. Changing a user's password, calling `signUp` directly, and `addUser` and `updateUser` took one.
  - An email has to look like one, 254 characters at most: `addUser` and `updateUser` took any text. The forms and `signUp` now take addresses they turned down, such as `o'neil@example.com` or `jānis@example.com`, which `tiny user` could add but the sign-in form refused.

  The checks are `validateEmail` and `validatePassword`, from `@ampatspell/tiny-server/users/validation`, with `maxEmailLength` and `passwordLength`: `@ampatspell/tiny-server/password-length` is gone. `EmailSchema`, from `@ampatspell/tiny/utils/schema`, is the email's for a remote function, as `PasswordSchema` is the password's: an app's `users.remote.ts`, from `tiny generate users`, can use it for `email` in `createUser` and `saveUser`.

## 0.42.0

### Minor Changes

- 2a4f409: `tiny check` formats the app, checks its types, lints it and builds it, with its own scripts. It fails if any does, or if the build warns of remote functions.
- 9939c88: A new password has to be 4 to 250 characters wherever it's set: until now only the forms and `tiny user` checked, so calling `signUp` directly, or `addUser` and `updateUser`, took any that wasn't empty. `signUp` rejects others with a 400. The limits are `passwordLength`, from `@ampatspell/tiny-server/password-length`. The sign-in form takes any password, with the new `currentPassword` validator, so those set before go on working.

  In an app with the users resource, use `PasswordSchema` from `@ampatspell/tiny/utils/schema` for `password` in `createUser` and `saveUser` (`v.optional(PasswordSchema)`), as `tiny generate` now does: without it, a password that's too short is a 500 and not a 400.

- 268f97d: The READMEs' links to each other and to the source work from npm too: they go to GitHub.
- 7521ab3: In dev and in the build, warn of remote functions anyone can call: those that don't assert who is signed in, and of an `assertUser()`, `assertRole()` or `assertId()` that isn't awaited, in any server code, which then stops no one, and can end the server.

  Mark one that's meant for anyone with `@public` in the comment above it, such as `getMessage`, `getGalleryByPermalink` and the daily's `get…Photos`, which apps have from `tiny generate`.

- c49ab76: The build's warnings of remote functions say where each is used, on which pages or only in the admin. It also warns of those marked `@public` that only the admin uses, and of queries on pages that some they reject may see, by the app's `validate.ts`, such as an admin's query on a page open to anyone.

  Mark a query its pages only call for those it's for with `@guarded` in the comment above it.

- 9939c88: Signing in and up is harder to abuse:

  - Trying too many passwords makes the next try wait, by address, by email and by both, and so does signing up often from one address. The forms say for how long; `signIn` and `signUp` reject with a 429, `ErrorCode.tooManyAttempts`.
  - Signing out ends the session, copies of its token included, and leaves the user's others signed in. A new password ends all of them, but for a session given as `keepSession`.
  - `defineRoles([…], { signUp: false })` closes sign-up: only admins add users then, but for the app's first one, who still signs up and becomes an admin.
  - What signs up has to look like an email.

  Everyone has to sign in once more after the update, which adds a `user_sessions` table. In an app with the users resource, whoever changes their own password there is signed out too, unless its `saveUser` calls `getUsers().updateUser(id, changes, { keepSession: (await getVerifiedToken())?.sessionId })`, as `tiny generate` now does.

  Behind a proxy, set adapter-node's `ADDRESS_HEADER`, such as to `x-forwarded-for`, as the `Dockerfile` from `tiny generate docker` now does: without it, everyone's tries count as one client's.

  `createAuth()` of `@ampatspell/tiny-server` takes the database service first: `createAuth(database, users, options)`.

- 949c1b5: Uploading files takes a signed-in user with a role other than `visitor`: until now anyone could, signed in or not. An app chooses the roles with `uploads` in `src/tiny/roles.ts`, such as `defineRoles(['editor'], { uploads: ['visitor', 'editor'] })`; `admin` always may.

  An app whose visitors upload files has to name `visitor` there.

## 0.41.0

No changes in this release.

## 0.40.0

### Minor Changes

- a2ef2ed: `tiny({ logging })` has an `events` scope, which logs each event the server sends to browsers: its type, who it's for and how many connections got it, not its data. `true` logs it too.
- a2ef2ed: `tiny({ logging })` has an `http` scope, which logs each request once it's responded to, in dev and in production: how long it took, its method and path, or a remote function's kind and name, and its status, a failed remote function's included. `true` logs it too. Where `http` is set, on or off, SvelteKit's own request lines are dropped in dev.

## 0.39.0

No changes in this release.

## 0.38.0

### Minor Changes

- e17b3ba: Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry, from the app's new `src/tiny/errors.ts`, which the backend loads on the server and in the browser (`virtual:tiny/errors`). Each error is logged first, as before, then given to it:

  - on the server, `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made: `createTinyServer()`, `createFiles()` and `createUsers()` take an `onError`;
  - in the browser, a page's unknown errors, from `handleError` in the new `@ampatspell/tiny/client`, and the events' own. The plugin gives an app without `src/hooks.client.ts` one that exports that `handleError`.

  The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.

## 0.37.0

No changes in this release.

## 0.36.0

### Minor Changes

- cea167d: The admin's dashboard renders the app's `src/tiny/dashboard.svelte`, when it has one, in place of its placeholder.

  `tiny generate message` adds one, `src/tiny/dashboard.svelte`, that shows the message.

## 0.35.0

### Minor Changes

- acb23a1: Markdown with components: `markdown/markdown.svelte` renders markdown in which a tag such as `<Goose name="Zeeba" />`
  renders a component the app defines in `src/tiny/markdown.ts` (`defineMarkdown()` from
  `@ampatspell/tiny/markdown/define`), its attributes checked by a valibot schema. Besides CommonMark, it has `~~strikethrough~~`. Its parser loads on first use, in a
  chunk of its own; `loadMarkdown()` from `@ampatspell/tiny/markdown/parse` parses on the server, for `tree.svelte`. `formatMarkdown()` from
  `@ampatspell/tiny/markdown/format` formats markdown with Prettier, loaded on first use.
- 14433b9: Server-pushed events over SSE. The server's `events` sends to a user (`send`), a role (`sendToRole`) or everyone
  (`broadcast`); the backend serves them at `/_public/events`, as `getEvents()` from `@ampatspell/tiny/server`, and
  `useEvent()` from `@ampatspell/tiny/events/events.svelte` listens. One tab per browser connects and passes events on to
  the others. A user changed or deleted gets `user-did-change` and refreshes who is signed in; an editor's save
  broadcasts `did-save`, so other devices refresh too; admins get `user-did-sign-up`, for the app to listen for: the `users`
  template refreshes its list on it. The app's `src/tiny/events.ts`
  (`defineEvents()`, copied by `tiny generate bootstrap`, and registered in `tiny.d.ts`) types its events and says
  whether visitors who aren't signed in connect too. `createId()` from `@ampatspell/tiny-server/id` no longer imports
  `node:crypto`, so the browser can load it too.
  `@ampatspell/tiny/broadcast.svelte` moves to `@ampatspell/tiny/events/broadcast.svelte`.

## 0.34.0

No changes in this release.

## 0.33.0

### Minor Changes

- fb1ef10: `fonts.svelte` builds the Google Fonts URL itself, without `google-fonts-helper`, whose `node:fs` import made app builds
  warn about modules externalized for the browser. Its `fonts` prop is now `Fonts`, exported from the component: each
  family maps axis tags to the values to load (`{ wght: [400, 700] }`, or `{}` for the default), plus an optional `display`.
- 6f340e2: An app's `src/tiny/server.ts` is a plain module for what its server code shares: `server` from
  `@ampatspell/tiny/server` is all its exports, typed as `Tiny.Server` once `tiny.d.ts` registers it. The Vite plugin
  serves it as `virtual:tiny/server`, and fails the load when the browser's code imports either. `tiny generate bootstrap`
  adds one, which imports `$app/server` so that it throws on the client, and its `tiny.d.ts` registers it: rerun it to
  update an app.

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
