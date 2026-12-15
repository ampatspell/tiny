# **name**

This app embeds tiny: a backend with an admin UI at `/_admin`, a SQLite database and file uploads. It is set up by
`tiny()` from `@ampatspell/tiny/vite` in `vite.config.ts`; what the app adds to it lives in `src/tiny`.

## src/tiny

- `resources.ts`: what the admin edits (`defineResources()`), each resource with its icon, loads and editors
- `resources/`: those resources' components and remote functions (`getDatabase()` from `@ampatspell/tiny/server`)
- `migrations/`: the app's database migrations, run as it starts (`npx tiny generate migration <description>` adds one)
- `database.ts`: the app's tables' types, written by `npx tiny types`
- `config.ts`: the app's settings (`defineTiny()`): users' roles besides the default ones (`visitor` and `admin`), the
  events the server pushes to the app's browsers and whether visitors who aren't signed in get them too, the thumbnails
  made of each image uploaded, who may see which pages (`defineValidate()`, a tree of paths and their roles; by
  default, `/_admin` is for admins), the app's emails by name (`defineEmails()`), each with demo props, for `emails` and
  `renderEmail()` from `@ampatspell/tiny/server`, and `onError`, what the errors tiny catches are reported with, besides
  being logged
- `emails/`: those emails, a Svelte component each, and the layout they share
- `markdown.ts`: the components markdown can use by name (`defineMarkdown()`), such as `<Goose />`, for
  `@ampatspell/tiny/markdown/markdown.svelte`
- `markdown/`: those components, a Svelte component each; markdown's styles are `src/lib/markdown.scss`, the backend's
  defaults with the app's changes
- `server.ts`: what the app's server code shares, such as an API client with its key, as `server` from
  `@ampatspell/tiny/server`; the browser can't load it. Its `deliverEmail` sends the emails `sendEmail()` renders with
  [Resend](https://resend.com), by `deliverWithResend()` from `@ampatspell/tiny-resend`: set `RESEND_API_KEY` and `EMAIL_FROM` (such as `App <hello@example.com>`), declared in
  `src/env.ts`, in `.env` and where the app runs. Until then, in dev, it logs them. Its `onSignedUp` sends the welcome
  email to whoever signs up
- `tiny.d.ts`: registers these with the backend (copied by bootstrap; don't edit)

The database and files are in `.tiny`, kept out of git: `npx tiny generate bootstrap` adds it to `.gitignore`.

## Commands

`npx tiny` picks one from a menu; `npx tiny <command>` runs one, and `npx tiny <command> --help` tells about it.

- `generate <name>`: add a resource (`list`, `single`, `daily`, `galleries`, …), an email or a migration; or
  `generate bootstrap`, tiny's defaults (safe to rerun)
- `migrate`: run pending migrations
- `types`: generate the app's tables' types into `src/tiny/database.ts`
- `db`: open the database in litecli (uvx) or sqlite3
- `purge`: delete the app's data (`.tiny`)

## DevTools

In `vite dev`, the app has Svelte DevTools in the Vite DevTools dock. Its icon starts hidden:

- **Shift+Option+D** (Shift+Alt+D off macOS) shows the dock, and it stays shown in that browser. The first time, it
  asks for the one-time code the dev server prints in the terminal.
- **Option+X** (Alt+X), held, is the Svelte Inspector: click an element to open its component in the editor. It
  works with the dock hidden, once the browser has entered the code.

`tiny({ devtools: false })` turns them off.
