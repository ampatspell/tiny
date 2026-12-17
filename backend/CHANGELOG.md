# @ampatspell/tiny

## 0.42.0

### Minor Changes

- f8c0d54: `assertRole()` takes more than one role, and lets in a user with any of them: `assertRole('admin', 'editor')`.
- 80cc653: A file field that takes any file says "Choose a file", not "Choose an file".
- b29166b: `sendEmail()` never delivers to an address at `example.com`: it logs the email instead.
- 4e1a4ef: `@ampatspell/tiny` has a guide for coding agents, `agents.md`: where its docs are, how to add a resource, what not to do, and how to sign in, see a change in a browser and check it. `tiny generate bootstrap` adds a section to the app's `AGENTS.md` that imports it, so updating tiny updates it, and `CLAUDE.md` imports that. Rerun it to add them to an app.
- 454cf0d: Markdown's lists keep their bullets and numbers in an app whose reset takes them off, such as Tailwind's. An app that added `list-style: revert` for that in `src/lib/markdown.scss` can remove it.
- 9939c88: A new password has to be 4 to 250 characters wherever it's set: until now only the forms and `tiny user` checked, so calling `signUp` directly, or `addUser` and `updateUser`, took any that wasn't empty. `signUp` rejects others with a 400. The limits are `passwordLength`, from `@ampatspell/tiny-server/password-length`. The sign-in form takes any password, with the new `currentPassword` validator, so those set before go on working.

  In an app with the users resource, use `PasswordSchema` from `@ampatspell/tiny/utils/schema` for `password` in `createUser` and `saveUser` (`v.optional(PasswordSchema)`), as `tiny generate` now does: without it, a password that's too short is a 500 and not a 400.

- 268f97d: The READMEs' links to each other and to the source work from npm too: they go to GitHub.
- 7e28d7a: The README and the guide for coding agents say how to use Tailwind in an app's pages.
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

- b534413: Fix the type of `slug` from `@ampatspell/tiny/utils/string` in apps, which had none: `@types/slug` is installed with the package.
- 949c1b5: Uploading files takes a signed-in user with a role other than `visitor`: until now anyone could, signed in or not. An app chooses the roles with `uploads` in `src/tiny/roles.ts`, such as `defineRoles(['editor'], { uploads: ['visitor', 'editor'] })`; `admin` always may.

  An app whose visitors upload files has to name `visitor` there.

### Patch Changes

- Updated dependencies [61663ba]
- Updated dependencies [4e1a4ef]
- Updated dependencies [2a4f409]
- Updated dependencies [6b5c48e]
- Updated dependencies [4e1a4ef]
- Updated dependencies [4e1a4ef]
- Updated dependencies [5a983c7]
- Updated dependencies [83911c8]
- Updated dependencies [9939c88]
- Updated dependencies [268f97d]
- Updated dependencies [7521ab3]
- Updated dependencies [c49ab76]
- Updated dependencies [9939c88]
- Updated dependencies [949c1b5]
- Updated dependencies [27380a1]
  - @ampatspell/tiny-cli@0.42.0
  - @ampatspell/tiny-vite@0.42.0
  - @ampatspell/tiny-server@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [58a8677]
- Updated dependencies [58a8677]
  - @ampatspell/tiny-cli@0.41.0
  - @ampatspell/tiny-server@0.41.0
  - @ampatspell/tiny-vite@0.41.0

## 0.40.0

### Minor Changes

- 12054fe: The app backs its data up to an S3-compatible bucket: in production each day, or each `BACKUP_EVERY_HOURS`, and at any time with `tiny backup`, which also runs in a production build. Setting `S3_ENDPOINT`, `S3_BUCKET`, `S3_PREFIX`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in the environment turns it on. Each backup is a compressed copy of the database, and the uploaded files that aren't there yet; those older than `BACKUP_KEEP_DAYS`, 30 without it, are deleted. One that fails goes to `onError`.
- a2ef2ed: `tiny({ logging })` has an `events` scope, which logs each event the server sends to browsers: its type, who it's for and how many connections got it, not its data. `true` logs it too.
- 43966c7: `/_public/health` responds with 200 if the app can read its database, else 503, for a healthcheck such as Docker's. It reports to `onError` when it starts failing. `DatabaseService` has `check()`.
- b3b23d8: `BACKUP_KEEP_MIGRATIONS`, an environment variable, sets how many copies of the database made before migrations are kept in `.tiny/backups`, by the app and by `tiny migrate`, `rollback` and `types`: 5 without it. With one that isn't a whole number, 1 or more, the app doesn't start. `createTinyServer()` and `openDatabase()` take it as `keepBackups`.
- 24ca782: What's logged of backups and restores has a scope, `[tiny] backup`, and so does what `@ampatspell/tiny-sentry` logs, `[tiny] sentry`, as the database's and the files' lines have.
- a2ef2ed: `tiny({ logging })` has an `http` scope, which logs each request once it's responded to, in dev and in production: how long it took, its method and path, or a remote function's kind and name, and its status, a failed remote function's included. `true` logs it too. Where `http` is set, on or off, SvelteKit's own request lines are dropped in dev.
- bcbdff2: `tiny restore` replaces the app's data with a backup from S3: it downloads and checks it, and the app swaps it in as it next starts, which the command asks a production app to do right away. What it replaced is kept for a week, for `tiny restore --undo`. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile` now sets, an app that can't open its database waits for that instead of exiting, so its container stays up to run the command in.
- 0174230: Shorten the intro logged as the server starts: how long it took, then `@ampatspell/tiny`'s version in place of the backend's and the server's, and where the data is.
- 43966c7: The app shuts down at once when asked to, such as on a deploy, where a browser with the events open used to hold it up for 30 seconds, or until Docker killed it: it ends its event streams, and closes the database after the last request. `createTinyServer()` resolves with `stop()` and `close()` for that, `EventsService` has `stop()`, and `FilesService`'s `thumbnails()` takes a `signal`.

### Patch Changes

- Updated dependencies [c0804c7]
- Updated dependencies [12054fe]
- Updated dependencies [43966c7]
- Updated dependencies [d824fca]
- Updated dependencies [a2ef2ed]
- Updated dependencies [6467919]
- Updated dependencies [2dd7f68]
- Updated dependencies [2dd7f68]
- Updated dependencies [43966c7]
- Updated dependencies [b3b23d8]
- Updated dependencies [24ca782]
- Updated dependencies [b8403bf]
- Updated dependencies [744156b]
- Updated dependencies [4c3aa4f]
- Updated dependencies [1159310]
- Updated dependencies [1159310]
- Updated dependencies [e911530]
- Updated dependencies [a2ef2ed]
- Updated dependencies [bcbdff2]
- Updated dependencies [bcbdff2]
- Updated dependencies [d9349e7]
- Updated dependencies [f7e211d]
- Updated dependencies [43966c7]
- Updated dependencies [24ca782]
- Updated dependencies [24ca782]
  - @ampatspell/tiny-cli@0.40.0
  - @ampatspell/tiny-server@0.40.0
  - @ampatspell/tiny-vite@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [e42e455]
  - @ampatspell/tiny-cli@0.39.0
  - @ampatspell/tiny-server@0.39.0
  - @ampatspell/tiny-vite@0.39.0

## 0.38.0

### Minor Changes

- e17b3ba: Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry, from the app's new `src/tiny/errors.ts`, which the backend loads on the server and in the browser (`virtual:tiny/errors`). Each error is logged first, as before, then given to it:

  - on the server, `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made: `createTinyServer()`, `createFiles()` and `createUsers()` take an `onError`;
  - in the browser, a page's unknown errors, from `handleError` in the new `@ampatspell/tiny/client`, and the events' own. The plugin gives an app without `src/hooks.client.ts` one that exports that `handleError`.

  The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.

- ed8aa98: `defineThumbnails()` takes one object, `{ types, preview }`: the thumbnails by variant name as `types`, in place of its first argument, and `preview` beside them, in place of its second. `tiny generate bootstrap`'s `thumbnails.ts` uses it.

### Patch Changes

- Updated dependencies [e17b3ba]
- Updated dependencies [ed8aa98]
  - @ampatspell/tiny-cli@0.38.0
  - @ampatspell/tiny-server@0.38.0
  - @ampatspell/tiny-vite@0.38.0

## 0.37.0

### Minor Changes

- f8f74bc: Move Resend into its own package, `@ampatspell/tiny-resend`: `deliverWithResend()` is imported from it, not from `@ampatspell/tiny/server/resend`, and is `undefined` without an `apiKey` or a `from`, leaving `sendEmail()` to log in dev. `tiny generate bootstrap` installs it.

### Patch Changes

- Updated dependencies [f8f74bc]
  - @ampatspell/tiny-cli@0.37.0
  - @ampatspell/tiny-server@0.37.0
  - @ampatspell/tiny-vite@0.37.0

## 0.36.0

### Minor Changes

- cea167d: The admin's dashboard renders the app's `src/tiny/dashboard.svelte`, when it has one, in place of its placeholder.

  `tiny generate message` adds one, `src/tiny/dashboard.svelte`, that shows the message.

### Patch Changes

- Updated dependencies [cea167d]
  - @ampatspell/tiny-vite@0.36.0
  - @ampatspell/tiny-cli@0.36.0
  - @ampatspell/tiny-server@0.36.0

## 0.35.0

### Minor Changes

- 7f6bd6f: Markdown in the admin renders in `.tiny-markdown`, not `.markdown`, so an app's `.markdown` styles, loaded by its root
  layout, don't reach the admin's previews.
- 0ecc2dd: `dist` ships declaration maps (`.d.ts.map`) pointing to the package's `src/lib`, so an editor's go-to-definition on an
  import from `@ampatspell/tiny` opens its source, `.ts` or `.svelte`, instead of a `.d.ts`.
- 9e035d9: `useEvents().emit()` sends an event to this browser's tabs only, the one that emits included, over the broadcast
  channel rather than the server: such as from `/_admin` to the app's pages open beside it. `useEvent()` listeners get it
  as they would one the server sent.
- acb23a1: Markdown with components: `markdown/markdown.svelte` renders markdown in which a tag such as `<Goose name="Zeeba" />`
  renders a component the app defines in `src/tiny/markdown.ts` (`defineMarkdown()` from
  `@ampatspell/tiny/markdown/define`), its attributes checked by a valibot schema. Besides CommonMark, it has `~~strikethrough~~`. Its parser loads on first use, in a
  chunk of its own; `loadMarkdown()` from `@ampatspell/tiny/markdown/parse` parses on the server, for `tree.svelte`. `formatMarkdown()` from
  `@ampatspell/tiny/markdown/format` formats markdown with Prettier, loaded on first use.
- 1b8c476: Markdown renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`,
  under `.tiny-backend`, so the app's pages get none of it; an app's own styles can `@use` it and change what they want
  after it.
- 411b38f: The preview shows a resource's public page from its editors that have none of their own, such as a daily photo's, and
  stops listening to a page in it once it loads another or closes.
- 5a340d5: `deliverWithResend({ apiKey, from })` from `@ampatspell/tiny/server/resend` delivers emails with Resend, logging them in
  dev without a key: `src/tiny/server.ts` exports it as `deliverEmail`. The backend depends on `resend`, so
  `tiny generate bootstrap` no longer installs it in the app.
- de0e8d7: A `ResourceEditor` or `ResourceList` subclass's `effect` runs in an `$effect` for as long as the editor or list lives,
  such as to listen for an event; what it returns cleans up.
- 1a47ef0: A list resource's sidebar is a `ResourceList` subclass, from `@ampatspell/tiny/resources/list.svelte`, given as its
  `list.model`; a resource's editor is now its `edit.model`, not `edit.editor`. The list holds the resource's `items` and
  says how each row shows its item, by a `label` function or a row `component` given `{ list, item }`, in place of
  `list.item`'s `{ fn }` and `{ component }`. A list's `defaults`, a new item's data, replace `edit.defaults`, its
  `frontend` the resource's `frontend` option, and its `add` the editor's `add`. `ResourceList<I, D>` takes `D`, what
  the resource's editor edits, for its `defaults`. `ResourceListItemProps<I, L>` is exported from `list.svelte` now.
  `tiny generate list`, `daily`, `galleries` and `users` add a list class, such as `GalleriesList`.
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
- cb0f699: A `string` field, a line of `text` or a `textarea`, takes a `format`: `plain`, the default, or `markdown`, whose editor
  has Format and Preview buttons, the preview rendered with the app's markdown components. A `password` takes none.

### Patch Changes

- Updated dependencies [9d6edc6]
- Updated dependencies [b8d28de]
- Updated dependencies [741b0cd]
- Updated dependencies [acb23a1]
- Updated dependencies [5a340d5]
- Updated dependencies [1a47ef0]
- Updated dependencies [14433b9]
- Updated dependencies [7b84ccb]
  - @ampatspell/tiny-cli@0.35.0
  - @ampatspell/tiny-vite@0.35.0
  - @ampatspell/tiny-server@0.35.0

## 0.34.0

### Minor Changes

- 2fd3661: An editor's `accessories` is an array of components, rendered in order before Save: `readonly accessories = [SendTest]`.
- 35227a0: The emails screen's send-test button is disabled while a test is sending, and reads "Send a test email to …".

### Patch Changes

- @ampatspell/tiny-cli@0.34.0
  - @ampatspell/tiny-server@0.34.0
  - @ampatspell/tiny-vite@0.34.0

## 0.33.0

### Minor Changes

- fb1ef10: `fonts.svelte` builds the Google Fonts URL itself, without `google-fonts-helper`, whose `node:fs` import made app builds
  warn about modules externalized for the browser. Its `fonts` prop is now `Fonts`, exported from the component: each
  family maps axis tags to the values to load (`{ wght: [400, 700] }`, or `{}` for the default), plus an optional `display`.
- 34640ff: `onSignedUp` exported from an app's `src/tiny/server.ts` is called once a user has signed up themselves, with
  `{ user, event }`: typed `OnSignedUp`, from `@ampatspell/tiny/server`. Signing up waits for it, and if it throws, logs
  the error and signs the user up anyway. `tiny generate bootstrap`'s `server.ts` tells how to export it.
- 8a91442: `sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders one of the app's emails, its props typed, and
  delivers it with `deliverEmail`, exported from the app's `src/tiny/server.ts` and typed `DeliverEmail`. Without one,
  it logs the email in dev, and rejects in production. `tiny generate bootstrap` installs `resend`, and its `server.ts`
  delivers with Resend, from `EMAIL_FROM` with `RESEND_API_KEY`, which its `src/env.ts` declares, logging each email in
  dev until those are set; its `onSignedUp` sends the welcome email.
- 4336337: The emails resource's screen has a button that sends the email, with its sample props, to the signed-in admin, through
  `sendEmail()`, and says where it went or why it didn't. An editor's `accessories`, a component given `{ editor }`, adds
  buttons to its screen's header, and `confirm()` takes `cancel: false`, for a message with only its confirm button.
- 6f340e2: An app's `src/tiny/server.ts` is a plain module for what its server code shares: `server` from
  `@ampatspell/tiny/server` is all its exports, typed as `Tiny.Server` once `tiny.d.ts` registers it. The Vite plugin
  serves it as `virtual:tiny/server`, and fails the load when the browser's code imports either. `tiny generate bootstrap`
  adds one, which imports `$app/server` so that it throws on the client, and its `tiny.d.ts` registers it: rerun it to
  update an app.

### Patch Changes

- Updated dependencies [3732ce6]
- Updated dependencies [fb1ef10]
- Updated dependencies [34640ff]
- Updated dependencies [8a91442]
- Updated dependencies [6f340e2]
  - @ampatspell/tiny-cli@0.33.0
  - @ampatspell/tiny-vite@0.33.0
  - @ampatspell/tiny-server@0.33.0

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
- 962e5b2: `tiny generate` adds everything `tiny scaffolds` did, and `tiny scaffolds` is gone: `tiny generate bootstrap`,
  `docker`, `message`, `galleries`, `users` and `emails`, beside `migration`, `email`, `single`, `list` and `daily`. One
  that takes a name asks for it if it isn't given; the others ask nothing but before overwriting a file.

  Its templates ship with the CLI, in `cli/templates`, in place of the playground's files loaded from GitHub: it works
  offline, and adds what its version knows. The app's files are parsed with `@sveltejs/sv-utils` (in place of ts-morph)
  and edited as text where it says, so they keep their formatting. The playground's `src/scaffold.json` and
  `src/generate.json` are gone, with its `single` and `list` resources and
  `templates`: a CLI from before this release can't scaffold or generate from GitHub any more.

- b81eb97: `defineResources` and `defineEmails` take a callback that returns an object of resources or emails, each named by its
  key, in place of builders handed to it and an array. `list` and `single` are imported from
  `@ampatspell/tiny/resources/define`, `email` from `@ampatspell/tiny/emails`, and take no name:

  - `defineResources(({ list }) => [list('galleries', { … })])` becomes `defineResources(() => ({ galleries: list({ … }) }))`;
  - `defineEmails(({ email }) => [email('welcome', { … })])` becomes `defineEmails(() => ({ welcome: email({ … }) }))`.

  `tiny generate` adds its entries to the object, importing `list`, `single` or `email` beside
  `defineResources` or `defineEmails`.

### Patch Changes

- Updated dependencies [1a978af]
- Updated dependencies [5d8d36e]
- Updated dependencies [4d5c0de]
- Updated dependencies [e3d7b45]
- Updated dependencies [962e5b2]
- Updated dependencies [b81eb97]
  - @ampatspell/tiny-vite@0.32.0
  - @ampatspell/tiny-cli@0.32.0
  - @ampatspell/tiny-server@0.32.0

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
