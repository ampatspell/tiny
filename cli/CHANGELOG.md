# @ampatspell/tiny-cli

## 0.53.0

### Minor Changes

- a26456e: `BACKUP_KEEP_MIGRATIONS` is gone, and `createTinyServer()`'s `keepBackups`: the latest 5 copies of the database, made before migrations, are kept.
- f85a285: The package comes with its `CHANGELOG.md`.

### Patch Changes

- Updated dependencies [7843e87]
- Updated dependencies [a26456e]
- Updated dependencies [2caf892]
- Updated dependencies [2caf892]
- Updated dependencies [f85a285]
  - @ampatspell/tiny-server@0.53.0

## 0.52.0

### Minor Changes

- d5ab7c1: Breaking: an item added to an array field has an `id` from the start, made in the browser. `handleArrayChanges`' `added` gets it with the item's values: store that one, instead of one from `createId()`. A photo added to a `FilesGrid` then stays selected once it's saved. A gallery's photos are saved again without failing when a save's reply got lost.
- 9f049ed: Components, and the page `tiny generate daily` makes, no longer use what Svelte 5.63 warns is deprecated: `class:` directives, now an object in `class`, and `{@const}`, now `{const … = $derived(…)}`.
- 800b1fb: What makes something new, and can be called anywhere, is `create…`; `use…` is for what's called as a component is made. From `@ampatspell/tiny`:

  - `useAction()` is `createAction()`.
  - `useEvents()` is gone: `emitEvent()` sends an event to this browser's tabs, and `onEvent()` listens to one outside a component, where `useEvent()` can't be called.

- 5ee884b: `createFilesGridLayout()`, from `files-grid/layout.svelte`, creates a `FilesGridLayout`, and `tiny generate galleries` uses it: `readonly layout = createFilesGridLayout({ field: getter(() => this.fields.record.files) })`.
- 596b61a: Breaking: a new item's id is made in the browser. An editor's `create` is given it, `create(id)`, and returns nothing: the remote function takes it as `IdSchema`, from `utils/schema`, and stores the item with it. `assertNewId(table, id)`, from `server`, first checks that it isn't used: pressing "Add" again after the network went down now says that the item was already added, instead of adding it twice or saying that its permalink is taken. An editor's `id` is always set, and its `isNew` says whether the item is yet to be created, so `ResourceEditorData` is gone: a `transform` takes the loader's data. `createId` moved from `server` to `utils/id`, for the browser too, and `addUser` takes an `id`.
- af50c72: `defineRoles()`, `defineThumbnails()` and `defineEvents()` take a function, as `defineResources()` and `defineEmails()` do: `defineRoles(() => ({ roles: ['editor'], signUp: false }))`.
- 8ca0938: A generated resource's editor is named after `ResourceEditor`, as its list is after `ResourceList`: `PostEditor`, not `PostEdit`.
- efe9a3b: Breaking: an editor's `component` is its `page`. An editor may also have an `add`, which "Add new" shows in place of its `page`: only the fields that are needed to add an item, without a `Form`. The `galleries` template has one, `add.svelte`, with the name and permalink.
- 79dc27a: A remote file's `variant.named()` always returns the variant, as it throws without it, so `named('2048x2048').url` needs no `?.`. `variant.find()` returns `undefined` instead of throwing, in place of `named()`'s second argument. A local file's `variant.forSize()` is removed. `RemoteFile`, its `RemoteFileVariant` and `LocalFile` are classes.
- 1b99e97: `FilesGrid`'s `aspectRatio` can also be the field that it's edited in: `<FilesGrid {layout} {aspectRatio}>`, not only its value. So can the `file` of `grid/file.svelte`: `<File file={record.file} {isSelected}>`.
- 3d94853: Breaking: `createFilesGridLayout()` always takes a `field`, and `FilesGrid` always shows the grid: leave it out for a new item with the editor's `add`, as the `galleries` template does.
- d20a25c: `FilesGrid`'s `item` snippet is also given `record`, the item's fields, `isDeleted` and `hasError`, and its `selected` snippet `record`.
- 51b7fd8: The `galleries` template's "Add new" form has only the name and permalink: the aspect ratio, 3x2 to begin with, and the description are edited on the gallery's own screen.
- 3e02807: `tiny generate theme` adds `src/tiny/theme.ts`, to change tiny's colors, light and dark, and its font. It has tiny's own, so nothing looks different until it's edited.
- ee0e551: `tiny generate list` and `daily` name an item after the list, without its plural: `posts` has a `Post`, `getPost`, `createPost` and `PostEditor`, not a `PostsItem`, `getPostsItem` and so on. `--item` calls it something else, as in `tiny generate list people --item person`. A name that doesn't end as a plural keeps `Item`: `JournalItem`. What's already generated stays as it is. The list also exports its rows' type, `PostSummary`.
- eb793f5: `sentry(mode)`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps with `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`, in `.env` or the environment. `tiny generate sentry` adds it to the Vite config. It is `sentrySourceMaps(loadSentryEnv(mode))`: `loadSentryEnv()`, also new, reads the three.
- 363b45c: Markdown's styles have `--markdown-code-border-size` and `--markdown-table-border-size`, `1px` by default: the width of a code block's border, and of a table's, the lines between its cells included.
- 3befd85: Markdown has variants, each with its own components, highlighted code and theme: `defineMarkdown(() => ({ default: markdown({ components, highlight, theme }), docs: markdown({ … }) }))`, rendered with `<Markdown {source} variant="docs" />` or parsed with `parse(source, { variant: 'docs' })`. An option a variant doesn't have is the `default` one's. `theme` is a Svelte component that the markdown renders inside, as its `children`, for styles over the app's `.markdown` ones. A markdown field takes a `variant`, whose components its Preview renders; the admin's styles and highlighting are the same in each.

  They replace highlight themes by name: `highlight.themes`, the `highlight` prop and `Tiny.MarkdownHighlight` are gone. The admin's code is always in the admin's themes.

- be1ce41: A `FilesGrid` shows which photos keep the form from being saved. When a save fails for one that isn't selected, it selects the first with an error, and scrolls to it. `grid/file.svelte` tints a photo red given `hasError`, as `tiny generate galleries` does: `<File … hasError={item.hasError} />`. An array's items and the fields have `hasError`, whether they show an error.
- c753702: The link to an item's public page has an icon of its own, `tabler--external-link`, as the sun is the light theme's. `tiny generate daily` gives "Daily" a calendar, `tabler--calendar`. Both are new in `icons`.
- 2111dbe: A `textarea` field's `rows` can be `fill`: it takes up the height its form has left, 6 lines at least. A `Form` with `size="fill"`, as a `FilesGrid`'s are, now fills the page's height as well as its width, which such a field needs. Only a `textarea` takes `rows` now, as it did nothing for the others. `tiny generate galleries` makes a gallery's description that tall.

  A markdown `textarea`'s Preview is as tall as the textarea, and scrolls, where it used to grow with its text.

- 5b42b58: A dropdown field's `value` has the type of the data it edits, such as `AspectRatio`, not just `string`, and so does what it serializes to. Its `items` have to have values of that type.

### Patch Changes

- Updated dependencies [596b61a]
- Updated dependencies [faa9d5b]
- Updated dependencies [80cbbc1]
- Updated dependencies [dccae9d]
- Updated dependencies [3485aeb]
  - @ampatspell/tiny-server@0.52.0

## 0.51.0

### Minor Changes

- ae629e1: tiny's reference is split into `docs`, a file for each topic, which ship with the package: server, resources, fields, access, files, emails, markdown, the server and errors modules, events, and running the app. The README keeps what an app defines, its types, Tailwind and the exports, with a table of the docs. The guide for coding agents points to each file.
- 15da59e: The guide for coding agents groups its rules: migrations, who may call what, and hooks, each in a section of its own. tiny's README opens with what's in it, puts running the app after what an app defines, and shows `sendEmail()` before `renderEmail()` and an app's events before sending them. Its two Hooks sections are SvelteKit's hooks and the server module's, and save errors are under Why a save failed, so that the link from Emails reaches `deliverEmail`.
- 76f629a: Markdown highlights fenced code with [Shiki](https://shiki.style), by default in tiny's own theme, with the colors of [ember-cli-zuglet's website](https://ember-cli-zuglet.web.app). `highlight` in `defineMarkdown()` sets the default theme and others by name, one of Shiki's or the app's own as JSON, and `false` leaves code plain, everywhere or for a name; `backend`, the admin's, is the default unless `themes` names it. A language loads the first time a block names it, and what fails to load leaves its blocks plain. A code block has a border, in `--markdown-border-color`, so a white theme's blocks show on a white page.

  What changes for an app:

  - Fenced code is highlighted unless `highlight: false`, for the app's pages too.
  - `defineMarkdown()` takes an object: `defineMarkdown({ components: { … } })` instead of a function giving the components, with `highlight: { theme: 'github-light', themes: { docs: 'nord' } }` beside them.
  - `parse` is async: `const { tree, error } = await parse(source, { highlight: 'docs' })`. `markdown.svelte` takes `highlight`, the name of a theme.
  - `src/tiny/tiny.d.ts` registers `markdown: typeof import('./markdown').default`, for `Tiny.MarkdownHighlight`, the themes' names: run `tiny generate bootstrap` to copy it again.

### Patch Changes

- @ampatspell/tiny-server@0.51.0

## 0.50.0

### Minor Changes

- bc9d758: Add `focus()` to the carousel, called through `bind:this`: it gives it the focus, for the arrow keys to move it.

  `tiny generate galleries`: on the public page, the arrow keys move the carousel after a photo is clicked in the grid.

- 1b99d43: `tiny generate galleries`: each gallery has an optional description, written in markdown, shown with the gallery's name above the grid on its public page, in place of the current photo's name. If you run it again in an app that has galleries, keep your migration, and add the column in a new one: `description`, `text`, not null, with `''` as its default.

### Patch Changes

- Updated dependencies [4f8c71e]
- Updated dependencies [d1cd1f3]
  - @ampatspell/tiny-server@0.50.0

## 0.49.0

### Minor Changes

- 37db936: The gallery is now a carousel: import `Carousel` from `@ampatspell/tiny-images/carousel/carousel.svelte` instead of `Gallery` from `@ampatspell/tiny-images/gallery.svelte`. Its images' type is `CarouselImage`, instead of `GalleryImage`. The space around each image is the CSS variable `--padding`, instead of the `padding` prop and its `GalleryPadding` type: `--padding="50px"`, not `padding={50}`.
- 0b084be: Add `@ampatspell/tiny-images/grid/grid.svelte`, a grid of thumbnails. The carousel now jumps to a changed `index`, instead of scrolling through the images on the way.

  `tiny generate galleries`: the public page has the grid below the carousel, which jumps to the photo that's clicked. Each gallery has an aspect ratio, the one most of its photos have, chosen in a dropdown, for the cells of that grid and of the one in the admin. If you run it again in an app that has galleries, keep your migration, and add the column in a new one: `aspect_ratio`, `text`, not null, with `3x2` as its default.

### Patch Changes

- @ampatspell/tiny-server@0.49.0

## 0.48.0

### Minor Changes

- 8a8ddbf: Rename `@ampatspell/tiny-embla` to `@ampatspell/tiny-images`. In an app that has it, such as from `tiny generate galleries`, run `npm uninstall @ampatspell/tiny-embla && npm install @ampatspell/tiny-images`, and import the gallery from `@ampatspell/tiny-images/gallery.svelte`.

### Patch Changes

- @ampatspell/tiny-server@0.48.0

## 0.47.0

### Minor Changes

- 00b02a7: `tiny generate galleries`: the public page shows the photos one at a time, to swipe through, and uses the `1024x1024` and `2048x2048` thumbnails too. It installs `@ampatspell/tiny-embla`, whose gallery shows them. Each photo has an address, `/galleries/<permalink>/<index>`. The page is now `src/routes/galleries/[permalink]/[[index]]/+page.svelte`: if you run it again in an app that has it as `[permalink]/+page.svelte`, delete that one.

### Patch Changes

- @ampatspell/tiny-server@0.47.0

## 0.46.0

### Minor Changes

- 3695699: The editors from `tiny generate single`, `list`, `daily` and `message` have a blank `knownErrors`, and call their commands in `this.withKnownErrors()`: fill it in to show an error beside the field it's about.
- 5a5c8fa: The users resource from `tiny generate users` shows that an email is already used beside its field. An app that has the resource shows it in the page's header, or in "Add new", above the fields, until it has `knownErrors` and calls `createUser` and `saveUser` in `this.withKnownErrors()`, as the template's `users.svelte.ts` does.
- 851ec48: Galleries from `tiny generate galleries` have a permalink each: adding or saving one with another's says so beside its field. Any number can have a blank one. Two could share a permalink, and its page then showed only one of them.

  An app that has the galleries resource stays as it is. To have it too, add a migration that makes the unique index as the template's `create_galleries.ts` does, once no two galleries share a permalink, and follow the template's `galleries.remote.ts` and `galleries.svelte.ts`.

### Patch Changes

- Updated dependencies [851ec48]
  - @ampatspell/tiny-server@0.46.0

## 0.45.0

### Patch Changes

- @ampatspell/tiny-server@0.45.0

## 0.44.0

### Minor Changes

- 41f25cc: `tiny generate bootstrap`'s layout loads Raleway in weights 400, 600 and 700, for text, markdown's headings and bold: only 400 was, so the browser made up the rest. In an app that has the layout already, change `Raleway: {}` to `Raleway: { wght: [400, 600, 700] }` in `src/routes/+layout.svelte`.
- 07a5fe9: Users have an optional full name: `fullName` on what `getUsers()` returns and who is signed in (`null` without one), and an option of `addUser` and `updateUser`, where blank or `null` removes it. The users resource from `tiny generate users` edits it.

  Its column is added by the migration that adds `users`, which a database from before this version has run already, so it wouldn't get it, and no one could sign in. Before starting the updated app, run `alter table users add column full_name text` on `.tiny/database.sqlite`, or delete the data with `npx tiny purge`.

### Patch Changes

- Updated dependencies [07a5fe9]
  - @ampatspell/tiny-server@0.44.0

## 0.43.0

### Minor Changes

- 7289c2c: The message from `tiny generate message` has a text color, chosen in its editor, black to start with.

  An app that has the message already keeps its `create_message` migration, also with `--overwrite`, which replaces the rest. Add the column first: `tiny generate migration add message text color`, with `db.schema.alterTable('message').addColumn('text_color', 'text', (column) => column.notNull().defaultTo('#000000')).execute()` in its `up`.

- bc7daf2: Tiny no longer warns of remote functions anyone can call, or of pages whose queries reject some who may see them, and `tiny check` no longer fails on that: it got ordinary code wrong too often. A remote function still has to assert who calls it, with `await assertRole('admin')`, and nothing checks that it does.

  `@public` and `@guarded` in the comments above them no longer mean anything, and can be taken out.

- 057a46c: What a user's email and new password can be is the same wherever they're set: the forms, `signUp`, `tiny user`, and `addUser` and `updateUser`. Users there already stay as they are.

  - A new password can't start or end with whitespace. Changing a user's password, calling `signUp` directly, and `addUser` and `updateUser` took one.
  - An email has to look like one, 254 characters at most: `addUser` and `updateUser` took any text. The forms and `signUp` now take addresses they turned down, such as `o'neil@example.com` or `jānis@example.com`, which `tiny user` could add but the sign-in form refused.

  The checks are `validateEmail` and `validatePassword`, from `@ampatspell/tiny-server/users/validation`, with `maxEmailLength` and `passwordLength`: `@ampatspell/tiny-server/password-length` is gone. `EmailSchema`, from `@ampatspell/tiny/utils/schema`, is the email's for a remote function, as `PasswordSchema` is the password's: an app's `users.remote.ts`, from `tiny generate users`, can use it for `email` in `createUser` and `saveUser`.

- fe8cc9c: The users resource from `tiny generate users` empties a user's "New password" once it's saved: it kept it, with Save still shown. An app that has the resource already can add `this.fields.record.password.rollback();` after `await saveUser(…)` in `src/tiny/resources/users/users.svelte.ts`.

### Patch Changes

- Updated dependencies [c4ebcb2]
- Updated dependencies [cc722ce]
- Updated dependencies [057a46c]
  - @ampatspell/tiny-server@0.43.0

## 0.42.0

### Minor Changes

- 61663ba: The section `tiny generate bootstrap` adds to `AGENTS.md` says to wait for asserts, to mark public remote functions with `@public`, and to run `npm run lint` too.
- 4e1a4ef: Fix the title of the README `tiny generate bootstrap` adds: the app's name, not `**name**`.
- 2a4f409: `tiny check` formats the app, checks its types, lints it and builds it, with its own scripts. It fails if any does, or if the build warns of remote functions.
- 6b5c48e: `tiny generate` and `tiny types` run the app's `format` script when they're done, if it has one.
- 4e1a4ef: `@ampatspell/tiny` has a guide for coding agents, `agents.md`: where its docs are, how to add a resource, what not to do, and how to sign in, see a change in a browser and check it. `tiny generate bootstrap` adds a section to the app's `AGENTS.md` that imports it, so updating tiny updates it, and `CLAUDE.md` imports that. Rerun it to add them to an app.
- 4e1a4ef: `tiny generate`'s `bootstrap`, `docker`, `sentry`, `message`, `galleries` and `users` take `--overwrite`, which replaces the app's files without asking. Without a terminal to ask in, they list the files they kept, and where the template's are. A file that's the same as the template's isn't asked about.
- 5a983c7: Fix `tiny generate message`'s `saveMessage`, which anyone could call, signed in or not: only admins and editors can save the message.

  An app that has the message already has to make the change itself, in `src/tiny/resources/message/message.remote.ts`. Import `assertRole` from `@ampatspell/tiny/server`, and start `saveMessage` with:

  ```ts
  await assertRole('admin', 'editor');
  ```

- 83911c8: The resources `tiny generate` adds pass the ESLint config that `sv create` adds: their commands mark the refreshes they don't wait for with `void`.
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

- 27380a1: `tiny user [email]` adds a user to the development database, an admin or with `--role` another of the app's roles, and prints their password unless `--password` gives it. For a user who is there already, it changes their role or password.

### Patch Changes

- Updated dependencies [9939c88]
- Updated dependencies [268f97d]
- Updated dependencies [9939c88]
  - @ampatspell/tiny-server@0.42.0

## 0.41.0

### Minor Changes

- 58a8677: The `README.md` that `tiny generate bootstrap` adds lists the environment variables tiny reads, to copy into `.env`.
- 58a8677: `tiny generate docker`'s `docker-compose.yml` no longer sets `BODY_SIZE_LIMIT`: set it in the `.env` beside it, such as `BODY_SIZE_LIMIT=100M`, or uploads over 512 KB fail.

### Patch Changes

- @ampatspell/tiny-server@0.41.0

## 0.40.0

### Minor Changes

- c0804c7: `tiny generate bootstrap` no longer imports `vitePreprocess` again in a Vite config that imports it under another name.
- 12054fe: The app backs its data up to an S3-compatible bucket: in production each day, or each `BACKUP_EVERY_HOURS`, and at any time with `tiny backup`, which also runs in a production build. Setting `S3_ENDPOINT`, `S3_BUCKET`, `S3_PREFIX`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in the environment turns it on. Each backup is a compressed copy of the database, and the uploaded files that aren't there yet; those older than `BACKUP_KEEP_DAYS`, 30 without it, are deleted. One that fails goes to `onError`.
- 43966c7: `tiny generate docker`'s `docker-compose.yml` passes every variable in the `.env` beside it on to the app, where each had to be named, has a healthcheck, gives the app time to shut down, and limits the container's log. Its `Dockerfile` installs `curl` for the healthcheck, so replace both files together. Variables set only in the shell no longer reach the app, only the build. It needs Docker Engine 25 and Docker Compose 2.24, or later.
- d824fca: `tiny generate docker`'s `Dockerfile` and `docker-compose.yml` pass `SENTRY_URL`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` to the build, for an app that uploads its source maps with `sentrySourceMaps()`, from the shell or the `.env` beside it.
- 2dd7f68: `tiny generate resend` sets an app up to send its emails with Resend: installs `@ampatspell/tiny-resend`, adds `RESEND_API_KEY` and `EMAIL_FROM` to `src/env.ts`, and to `src/tiny/server.ts` `deliverEmail` and `onSignedUp`, which sends the welcome email. `tiny generate bootstrap` no longer adds any of these: an app sends no email to whoever signs up until it's run.
- 2dd7f68: `tiny generate sentry` sets an app up to report its errors to Sentry, or a server like it: installs `@ampatspell/tiny-sentry`, adds `src/tiny/errors.ts` and `SENTRY_DSN` in `src/env.ts`, and `sentrySourceMaps()` in the Vite config, which uploads a production build's source maps.
- b3b23d8: `BACKUP_KEEP_MIGRATIONS`, an environment variable, sets how many copies of the database made before migrations are kept in `.tiny/backups`, by the app and by `tiny migrate`, `rollback` and `types`: 5 without it. With one that isn't a whole number, 1 or more, the app doesn't start. `createTinyServer()` and `openDatabase()` take it as `keepBackups`.
- b8403bf: `tiny generate migration` adds the migration without loading the app through Vite: it's faster, and works while the app's Vite config doesn't.
- 4c3aa4f: The migrations `tiny generate` adds have a `down`, which drops the tables their `up` creates. In one from `tiny generate migration` it throws until written, as its `up` does.
- e911530: Every `tiny` command refuses options and arguments it doesn't take, and shows its usage, rather than ignore them: `tiny purge --dry-run --yes` deleted the app's data.
- bcbdff2: `tiny restore --from <prefix>` restores another instance's backup from the same bucket, to move data between development and production. Before it asks, it says how many users and files the current data and the backup have.
- bcbdff2: `tiny restore` replaces the app's data with a backup from S3: it downloads and checks it, and the app swaps it in as it next starts, which the command asks a production app to do right away. What it replaced is kept for a week, for `tiny restore --undo`. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile` now sets, an app that can't open its database waits for that instead of exiting, so its container stays up to run the command in.
- d9349e7: `tiny rollback` undoes the app's latest migration with its `down`, once confirmed (or with `--yes`), having backed up the database: for changing a migration while developing it. The server has `rollbackDatabase()`, and `DatabaseService` `latestMigration()` and `rollback()`.
- f7e211d: In development, `tiny s3` opens the app's folder in the bucket, with its backups, in [rclone](https://rclone.org)'s browser, or with `--all` the whole bucket. It and `tiny db` say how to install rclone and litecli when they're missing.

### Patch Changes

- Updated dependencies [12054fe]
- Updated dependencies [a2ef2ed]
- Updated dependencies [6467919]
- Updated dependencies [43966c7]
- Updated dependencies [b3b23d8]
- Updated dependencies [24ca782]
- Updated dependencies [744156b]
- Updated dependencies [4c3aa4f]
- Updated dependencies [1159310]
- Updated dependencies [1159310]
- Updated dependencies [a2ef2ed]
- Updated dependencies [bcbdff2]
- Updated dependencies [d9349e7]
- Updated dependencies [f7e211d]
- Updated dependencies [43966c7]
- Updated dependencies [24ca782]
- Updated dependencies [24ca782]
  - @ampatspell/tiny-server@0.40.0

## 0.39.0

### Minor Changes

- e42e455: `tiny generate docker`'s `docker-compose.yml` passes `SENTRY_DSN` on to the app, from the shell or the `.env` beside it.

### Patch Changes

- @ampatspell/tiny-server@0.39.0

## 0.38.0

### Minor Changes

- e17b3ba: Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry, from the app's new `src/tiny/errors.ts`, which the backend loads on the server and in the browser (`virtual:tiny/errors`). Each error is logged first, as before, then given to it:

  - on the server, `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made: `createTinyServer()`, `createFiles()` and `createUsers()` take an `onError`;
  - in the browser, a page's unknown errors, from `handleError` in the new `@ampatspell/tiny/client`, and the events' own. The plugin gives an app without `src/hooks.client.ts` one that exports that `handleError`.

  The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.

- ed8aa98: `defineThumbnails()` takes one object, `{ types, preview }`: the thumbnails by variant name as `types`, in place of its first argument, and `preview` beside them, in place of its second. `tiny generate bootstrap`'s `thumbnails.ts` uses it.

### Patch Changes

- Updated dependencies [e17b3ba]
  - @ampatspell/tiny-server@0.38.0

## 0.37.0

### Minor Changes

- f8f74bc: Move Resend into its own package, `@ampatspell/tiny-resend`: `deliverWithResend()` is imported from it, not from `@ampatspell/tiny/server/resend`, and is `undefined` without an `apiKey` or a `from`, leaving `sendEmail()` to log in dev. `tiny generate bootstrap` installs it.

### Patch Changes

- @ampatspell/tiny-server@0.37.0

## 0.36.0

### Patch Changes

- @ampatspell/tiny-server@0.36.0

## 0.35.0

### Minor Changes

- 9d6edc6: `tiny generate bootstrap` adds `src/lib/markdown.scss`, imported by the root layout: the backend's markdown styles,
  `@ampatspell/tiny/markdown/markdown.scss`, for the app to change.
- b8d28de: `tiny generate bootstrap` adds `src/tiny/markdown.ts`, the components markdown can use, with a `Goose` in
  `src/tiny/markdown/goose.svelte`.
- 741b0cd: `src/tiny/emails.ts` imports each email's component capitalized, as `Welcome`: in `tiny generate bootstrap`'s template
  and in what `tiny generate email` adds.
- 5a340d5: `deliverWithResend({ apiKey, from })` from `@ampatspell/tiny/server/resend` delivers emails with Resend, logging them in
  dev without a key: `src/tiny/server.ts` exports it as `deliverEmail`. The backend depends on `resend`, so
  `tiny generate bootstrap` no longer installs it in the app.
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
- 7b84ccb: `tiny generate users`' `UsersList` listens for sign-ups in its `effect`, only while the list of users is shown, not
  for as long as the app is open.

### Patch Changes

- Updated dependencies [14433b9]
  - @ampatspell/tiny-server@0.35.0

## 0.34.0

### Patch Changes

- @ampatspell/tiny-server@0.34.0

## 0.33.0

### Minor Changes

- 3732ce6: `tiny generate docker`'s `docker-compose.yml` passes on `RESEND_API_KEY` and `EMAIL_FROM`, from the shell or the `.env`
  beside it, and its `.dockerignore` keeps `.env` out of the image.
- 34640ff: `onSignedUp` exported from an app's `src/tiny/server.ts` is called once a user has signed up themselves, with
  `{ user, event }`: typed `OnSignedUp`, from `@ampatspell/tiny/server`. Signing up waits for it, and if it throws, logs
  the error and signs the user up anyway. `tiny generate bootstrap`'s `server.ts` tells how to export it.
- 8a91442: `sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders one of the app's emails, its props typed, and
  delivers it with `deliverEmail`, exported from the app's `src/tiny/server.ts` and typed `DeliverEmail`. Without one,
  it logs the email in dev, and rejects in production. `tiny generate bootstrap` installs `resend`, and its `server.ts`
  delivers with Resend, from `EMAIL_FROM` with `RESEND_API_KEY`, which its `src/env.ts` declares, logging each email in
  dev until those are set; its `onSignedUp` sends the welcome email.
- 6f340e2: An app's `src/tiny/server.ts` is a plain module for what its server code shares: `server` from
  `@ampatspell/tiny/server` is all its exports, typed as `Tiny.Server` once `tiny.d.ts` registers it. The Vite plugin
  serves it as `virtual:tiny/server`, and fails the load when the browser's code imports either. `tiny generate bootstrap`
  adds one, which imports `$app/server` so that it throws on the client, and its `tiny.d.ts` registers it: rerun it to
  update an app.

### Patch Changes

- @ampatspell/tiny-server@0.33.0

## 0.32.0

### Minor Changes

- 5d8d36e: `tiny generate emails` registers the backend's emails resource, `emails: emails()`, in `src/tiny/resources.ts`.
- 4d5c0de: Emails from Svelte components: `renderEmail(component, props)` from `@ampatspell/tiny/server` renders one to its subject
  (its `<title>`), its HTML with the CSS inlined and its custom properties resolved, and its plain text; `emails` has the
  app's, by name, from `defineEmails()` in `src/tiny/emails.ts`: each its component and `sample`, demo props checked
  against its own, typed once registered (`Tiny.Emails`). Tiny's Vite plugin compiles the components in `src/tiny/emails`
  with `css="injected"`, for their styles to be inlined. `tiny generate bootstrap` adds `vitePreprocess()` to the Vite
  config, which compiles their SCSS, and adds `src/tiny/emails.ts`, a welcome email and their layout, which declares the
  emails' colors and fonts.
- e3d7b45: `tiny generate email <name>` adds an email: `src/tiny/emails/<name>.svelte`, in the emails' layout, defined in
  `src/tiny/emails.ts` with a sample.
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

- @ampatspell/tiny-server@0.32.0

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
