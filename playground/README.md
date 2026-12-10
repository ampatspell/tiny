# playground

A sample app with tiny embedded, for working on tiny. `npm run dev` at the repository root runs it at
http://localhost:5173, with the admin at http://localhost:5173/_admin. It logs each query and file operation
(`tiny({ logging: true })`).

It has three sections, which are also the scaffolds `tiny scaffolds` copies into other apps:

- `messages`: an index page that renders a message over a background photo;
- `galleries`: photo galleries, each with a public page at `/galleries/<permalink>`;
- `users`: user accounts and their roles.

[scaffold.json](scaffold.json) lists each scaffold's files, the icon it is registered with and the thumbnails it uses.
When you change a section's files, update it too.

Run the `tiny` command here with `npm run tiny` (or `npm run tiny -w playground` from the root).

The rest of this README is what `tiny bootstrap` writes into an app.

## tiny

This app embeds tiny: a backend with an admin UI at `/_admin`, a SQLite database and file uploads. It is set up by
`tiny()` from `@tiny/vite` in `vite.config.ts`; what the app adds to it lives in `src/tiny`.

### src/tiny

- `resources.ts`: what the admin edits (`defineResources()`), each resource with its icon, loads and editors
- `resources/`: those resources' components and remote functions (`getDatabase()` from `@tiny/backend/server`)
- `migrations/`: the app's database migrations, run as it starts (`npx tiny migration <description>` adds one)
- `database.ts`: the app's tables' types, written by `npx tiny types`
- `thumbnails.ts`: the thumbnails made of each image uploaded
- `roles.ts`: users' roles besides the default ones (`visitor` and `admin`)
- `validate.ts`: who may see which pages (`defineValidate()`, a tree of paths and their roles); by default, `/_admin` is for admins
- `tiny.d.ts`: registers these with the backend (generated; don't edit)

The database and files are in `.tiny`, kept out of git: `npx tiny bootstrap` adds it to `.gitignore`.

### Commands

`npx tiny` picks one from a menu; `npx tiny <command>` runs one, and `npx tiny <command> --help` tells about it.

- `bootstrap`: add tiny's defaults to the app (safe to rerun)
- `migration <description>`: add a migration
- `migrate`: run pending migrations
- `types`: generate the app's tables' types into `src/tiny/database.ts`
- `db`: open the database in litecli (uvx) or sqlite3
- `purge`: delete the app's data (`.tiny`)
- `scaffolds [name]`: add a section (messages, galleries, users, …) from GitHub

### DevTools

In `vite dev`, the app has Svelte DevTools in the Vite DevTools dock. Its icon starts hidden:

- **Shift+Option+D** (Shift+Alt+D off macOS) shows the dock, and it stays shown in that browser. The first time, it
  asks for the one-time code the dev server prints in the terminal.
- **Option+X** (Alt+X), held, is the Svelte Inspector: click an element to open its component in the editor. It
  works with the dock hidden, once the browser has entered the code.

`tiny({ devtools: false })` turns them off.
