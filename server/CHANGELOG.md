# @ampatspell/tiny-server

## 0.53.0

### Minor Changes

- 7843e87: In dev, saving a file that tiny's server is made with, such as `src/tiny/thumbnails.ts` or `emails.ts`, no longer leaves the server from before running beside the new one, with its event streams, background jobs, hourly tidying and database. It's stopped as the new one opens, as when the app shuts down, and its database is closed 10 seconds later.
- a26456e: `BACKUP_KEEP_MIGRATIONS` is gone, and `createTinyServer()`'s `keepBackups`: the latest 5 copies of the database, made before migrations, are kept.
- 2caf892: Each message tiny logs on the server starts with the time: the local time with its offset, `2026-12-29 15:29:04+02:00 [tiny] …`, or without one the time in the app's time zone set with `tiny({ timezone: 'Europe/Riga' })` in the Vite config. In dev, the local time has no offset either. With a time zone that doesn't exist, the app doesn't build, or start in dev.
- 2caf892: An object as `logging`, in `tiny()` and `createTinyServer()`, logs all but what's `false` in it: `{ database: false }` leaves out the queries. In dev, SvelteKit's own lines for requests only show with `logging: false`.
- f85a285: The package comes with its `CHANGELOG.md`.

## 0.52.0

### Minor Changes

- 596b61a: Breaking: a new item's id is made in the browser. An editor's `create` is given it, `create(id)`, and returns nothing: the remote function takes it as `IdSchema`, from `utils/schema`, and stores the item with it. `assertNewId(table, id)`, from `server`, first checks that it isn't used: pressing "Add" again after the network went down now says that the item was already added, instead of adding it twice or saying that its permalink is taken. An editor's `id` is always set, and its `isNew` says whether the item is yet to be created, so `ResourceEditorData` is gone: a `transform` takes the loader's data. `createId` moved from `server` to `utils/id`, for the browser too, and `addUser` takes an `id`.
- faa9d5b: `tiny()` logs everything the server does by default, as with `logging: true`: queries with their values, file operations, events and requests, in dev and in production. `logging: false` turns it off, and `logging: { http: true }`, for one, logs only requests.
- 80cbbc1: Editors show docs for the props of the carousel and the grid, and for `SignInOptions`, `TinyOptions` and `tiny()`.
- dccae9d: `secret(value, label)`, from `@ampatspell/tiny/server`, gives a query a value that's logged as its label: `<token>` for `secret(token, 'token')`. Users' password hashes are logged as `<password>`.
- 3485aeb: The types of what tiny's functions return are written out, with their docs: the server's services (`FilesService`, `UsersService`, `AuthService`, `EventsService`, `DatabaseService`), `TinyServer`, `Settings`, `RolesDefinition`, `ThumbnailsDefinition`, `EventsDefinition`, `RenderedEmail`, and markdown's `Markdown` and `MarkdownResult`. New are `TinyServices`, the services `createTinyServer()` makes, and `ParseOptions`, what markdown's `parse` takes.

  What an app defines in `src/tiny` is a `*Definition`, one type for what's given and what's returned: `Email` is now `EmailDefinition`, `MarkdownComponent` is `MarkdownComponentDefinition`, `MarkdownOptions` is `MarkdownDefinition`, and `ThumbnailsOptions` is `ThumbnailsDefinition`, whose `preview` is optional: `defineThumbnails()` returns it as it's given.

## 0.51.0

No changes in this release.

## 0.50.0

### Minor Changes

- 4f8c71e: The READMEs say that columns are snake_case in migrations and camelCase in queries, and that `assertUser()` lets in visitors. The guide for coding agents says that uploaded files are public by their id, what an app's own hooks have to do, and where an editor's reactivity is explained.
- d1cd1f3: `startJob()` runs work that outlives a request, such as sending an email to each subscriber, and gives it the services: shutting down aborts its signal and waits for it before closing the database, and what it throws once stopped isn't reported. tiny's README says how to use it, and that `sendEmail()` to several addresses shows them to each other. The guide for coding agents says how to add a generated table's columns, and how to read a query right after refreshing it.

## 0.49.0

No changes in this release.

## 0.48.0

No changes in this release.

## 0.47.0

No changes in this release.

## 0.46.0

### Minor Changes

- 851ec48: An `error()`'s `code` can be one of the app's own, such as `permalink-taken`: `isErrorCode()` and `hasErrorCode()` take it too. `isUniqueViolation()`, from `@ampatspell/tiny/server`, tells whether what the database threw is a unique index failing. In `@ampatspell/tiny-server`, it's a function of its own, no longer the database service's.

## 0.45.0

No changes in this release.

## 0.44.0

### Minor Changes

- 07a5fe9: Users have an optional full name: `fullName` on what `getUsers()` returns and who is signed in (`null` without one), and an option of `addUser` and `updateUser`, where blank or `null` removes it. The users resource from `tiny generate users` edits it.

  Its column is added by the migration that adds `users`, which a database from before this version has run already, so it wouldn't get it, and no one could sign in. Before starting the updated app, run `alter table users add column full_name text` on `.tiny/database.sqlite`, or delete the data with `npx tiny purge`.

## 0.43.0

### Minor Changes

- c4ebcb2: The `user_sessions` table is added by the migration that adds `users`, not by one of its own.

  A database from before 0.42.0 has run that migration already, so it wouldn't get the table, and no one could sign in. Update the app to 0.42.0 first and start it once, which adds the table, or delete the data with `npx tiny purge`. One that has run 0.42.0 is fine: it only logs, as it starts, that `20261217085109_user_sessions` has run but isn't in this build.

- cc722ce: A user's new role counts right away, with the token they have: it no longer has to be renewed. An editor made an admin while at `/_admin` gets the page, where it could stay at "Your role has changed" until the page was loaded again. Tokens no longer carry the role, and those made before stay valid.

  Removed, as nothing needs them now:

  - `@ampatspell/tiny`: `ErrorCode.roleChanged`, which `assertRole` rejected with, `@ampatspell/tiny/auth` (`isRoleChanged`, `isRoleChangedBody`), `@ampatspell/tiny/auth/renewal` (`renewToken`), the `renew` command, and `isRoleChanged` of `getCurrentUser()` and `useCurrentUser()`.
  - `@ampatspell/tiny-server`: `auth.renew`, and the `role` of what `auth.verifyToken` resolves to.

- 057a46c: What a user's email and new password can be is the same wherever they're set: the forms, `signUp`, `tiny user`, and `addUser` and `updateUser`. Users there already stay as they are.

  - A new password can't start or end with whitespace. Changing a user's password, calling `signUp` directly, and `addUser` and `updateUser` took one.
  - An email has to look like one, 254 characters at most: `addUser` and `updateUser` took any text. The forms and `signUp` now take addresses they turned down, such as `o'neil@example.com` or `jānis@example.com`, which `tiny user` could add but the sign-in form refused.

  The checks are `validateEmail` and `validatePassword`, from `@ampatspell/tiny-server/users/validation`, with `maxEmailLength` and `passwordLength`: `@ampatspell/tiny-server/password-length` is gone. `EmailSchema`, from `@ampatspell/tiny/utils/schema`, is the email's for a remote function, as `PasswordSchema` is the password's: an app's `users.remote.ts`, from `tiny generate users`, can use it for `email` in `createUser` and `saveUser`.

## 0.42.0

### Minor Changes

- 9939c88: A new password has to be 4 to 250 characters wherever it's set: until now only the forms and `tiny user` checked, so calling `signUp` directly, or `addUser` and `updateUser`, took any that wasn't empty. `signUp` rejects others with a 400. The limits are `passwordLength`, from `@ampatspell/tiny-server/password-length`. The sign-in form takes any password, with the new `currentPassword` validator, so those set before go on working.

  In an app with the users resource, use `PasswordSchema` from `@ampatspell/tiny/utils/schema` for `password` in `createUser` and `saveUser` (`v.optional(PasswordSchema)`), as `tiny generate` now does: without it, a password that's too short is a 500 and not a 400.

- 268f97d: The READMEs' links to each other and to the source work from npm too: they go to GitHub.
- 9939c88: Signing in and up is harder to abuse:

  - Trying too many passwords makes the next try wait, by address, by email and by both, and so does signing up often from one address. The forms say for how long; `signIn` and `signUp` reject with a 429, `ErrorCode.tooManyAttempts`.
  - Signing out ends the session, copies of its token included, and leaves the user's others signed in. A new password ends all of them, but for a session given as `keepSession`.
  - `defineRoles([…], { signUp: false })` closes sign-up: only admins add users then, but for the app's first one, who still signs up and becomes an admin.
  - What signs up has to look like an email.

  Everyone has to sign in once more after the update, which adds a `user_sessions` table. In an app with the users resource, whoever changes their own password there is signed out too, unless its `saveUser` calls `getUsers().updateUser(id, changes, { keepSession: (await getVerifiedToken())?.sessionId })`, as `tiny generate` now does.

  Behind a proxy, set adapter-node's `ADDRESS_HEADER`, such as to `x-forwarded-for`, as the `Dockerfile` from `tiny generate docker` now does: without it, everyone's tries count as one client's.

  `createAuth()` of `@ampatspell/tiny-server` takes the database service first: `createAuth(database, users, options)`.

## 0.41.0

No changes in this release.

## 0.40.0

### Minor Changes

- 12054fe: The app backs its data up to an S3-compatible bucket: in production each day, or each `BACKUP_EVERY_HOURS`, and at any time with `tiny backup`, which also runs in a production build. Setting `S3_ENDPOINT`, `S3_BUCKET`, `S3_PREFIX`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in the environment turns it on. Each backup is a compressed copy of the database, and the uploaded files that aren't there yet; those older than `BACKUP_KEEP_DAYS`, 30 without it, are deleted. One that fails goes to `onError`.
- a2ef2ed: `tiny({ logging })` has an `events` scope, which logs each event the server sends to browsers: its type, who it's for and how many connections got it, not its data. `true` logs it too.
- 6467919: What the server does to its files in the background, such as `made 47 missing thumbnail(s)`, is logged in the `files` scope, as the other lines about files. It's still logged without `logging`, but no longer with `logging`'s `files`, whose own lines say the same.
- 43966c7: `/_public/health` responds with 200 if the app can read its database, else 503, for a healthcheck such as Docker's. It reports to `onError` when it starts failing. `DatabaseService` has `check()`.
- b3b23d8: `BACKUP_KEEP_MIGRATIONS`, an environment variable, sets how many copies of the database made before migrations are kept in `.tiny/backups`, by the app and by `tiny migrate`, `rollback` and `types`: 5 without it. With one that isn't a whole number, 1 or more, the app doesn't start. `createTinyServer()` and `openDatabase()` take it as `keepBackups`.
- 24ca782: What's logged of backups and restores has a scope, `[tiny] backup`, and so does what `@ampatspell/tiny-sentry` logs, `[tiny] sentry`, as the database's and the files' lines have.
- 744156b: The database is backed up before it's migrated, as the app starts or with `tiny migrate`: copied to `.tiny/backups/<timestamp>-<random>.sqlite`, where the latest 5 are kept. If it can't be, nothing is migrated and the app doesn't start. `DatabaseService` has `backup()`, `executedMigrations()` and `pendingMigrations()`.
- 4c3aa4f: The migrations `tiny generate` adds have a `down`, which drops the tables their `up` creates. In one from `tiny generate migration` it throws until written, as its `up` does.
- 1159310: Pending migrations run in one transaction: if one fails, none of them is applied, where its first changes used to stay and break the next start. Foreign keys aren't enforced while they run, so a table can be rebuilt without deleting the rows that reference it, and migrations that leave rows referencing missing ones fail. Processes that migrate at the same time take turns, where one used to fail. A migration can no longer open a transaction of its own.
- 1159310: An app starts on a database that a newer build has migrated, so the previous build can be deployed again: migrations that have run but that the build doesn't have are logged and left alone, where they used to stop it from starting.
- a2ef2ed: `tiny({ logging })` has an `http` scope, which logs each request once it's responded to, in dev and in production: how long it took, its method and path, or a remote function's kind and name, and its status, a failed remote function's included. `true` logs it too. Where `http` is set, on or off, SvelteKit's own request lines are dropped in dev.
- bcbdff2: `tiny restore` replaces the app's data with a backup from S3: it downloads and checks it, and the app swaps it in as it next starts, which the command asks a production app to do right away. What it replaced is kept for a week, for `tiny restore --undo`. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile` now sets, an app that can't open its database waits for that instead of exiting, so its container stays up to run the command in.
- d9349e7: `tiny rollback` undoes the app's latest migration with its `down`, once confirmed (or with `--yes`), having backed up the database: for changing a migration while developing it. The server has `rollbackDatabase()`, and `DatabaseService` `latestMigration()` and `rollback()`.
- f7e211d: In development, `tiny s3` opens the app's folder in the bucket, with its backups, in [rclone](https://rclone.org)'s browser, or with `--all` the whole bucket. It and `tiny db` say how to install rclone and litecli when they're missing.
- 43966c7: The app shuts down at once when asked to, such as on a deploy, where a browser with the events open used to hold it up for 30 seconds, or until Docker killed it: it ends its event streams, and closes the database after the last request. `createTinyServer()` resolves with `stop()` and `close()` for that, `EventsService` has `stop()`, and `FilesService`'s `thumbnails()` takes a `signal`.
- 24ca782: With `logging`'s `files`, a planned thumbnail made as the app starts, such as after a restore, is logged once, not again in its file's `thumbnails of …` line.
- 24ca782: The log says what's deleted of the files nothing uses, and of the folders left over without a file, or that there's nothing to delete: `no unused files to delete`, not `collected nothing`.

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

No changes in this release.

## 0.35.0

### Minor Changes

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

No changes in this release.

## 0.32.0

No changes in this release.

## 0.31.0

### Minor Changes

- ea1cb8b: `files.attach(rows, 'fileId', variants)` gives each file only `variants` (`Tiny.Thumbnail`s), so a page needn't give out originals or large thumbnails.
- e07d308: Lazy thumbnails: a thumbnail with `lazy: true` and a `plan` is made when it's first read instead of when an image is
  saved. Its variant has its planned content type and dimensions from the start, and a `size` of `null` until it's made.
  `inside()` plans what it makes, and `lazy(inside(2048, 2048))` makes it lazy. `file_variants.size` is now nullable.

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

No changes in this release.

## 0.24.2

No changes in this release.

## 0.24.1

No changes in this release.

## 0.24.0

No changes in this release.

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite
