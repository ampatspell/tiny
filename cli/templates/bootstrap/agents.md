## Tiny

This app embeds [tiny](https://github.com/ampatspell/tiny), `@ampatspell/tiny`: a backend with an admin UI at `/_admin`,
a SQLite database (Kysely), users with roles, and file uploads. What the app adds to it is in `src/tiny`. Tiny is
probably newer than what you know: look things up in the installed packages rather than guess.

### Where to look

- `node_modules/@ampatspell/tiny/README.md`: resources, remote functions, emails, markdown, events. The READMEs of
  `tiny-cli` (commands), `tiny-server` (database, migrations, files, backups) and `tiny-vite` (options) are beside it;
  where they link to each other, `../server` is `../tiny-server`.
- `node_modules/@ampatspell/tiny-cli/templates/galleries`: a whole resource to follow, with validation, file uploads, an
  array of rows in a table of their own, and a public page.
- `node_modules/@ampatspell/tiny/src/lib`: the source. An editor's field types (`string`, `number`, `date`, `color`,
  `dropdown`, `file`, `array`) and their options are in `fields/fields/*.svelte.ts`.

### Adding what the admin edits

1. Start with a generator: `npx tiny generate list <name>` for many rows, `single <name>` for one, or a ready-made one
   (`npx tiny generate --help`). It adds the table's migration, the resource in `src/tiny/resources/<name>` and its entry
   in `src/tiny/resources.ts`, then migrates.
2. Add columns with a migration: `npx tiny generate migration <description>`, write its `up` and `down`, then run
   `npx tiny types`, which migrates and writes `src/tiny/database.ts`.
3. Follow each column through: the query that selects it and the valibot schemas of the create and save commands
   (`<name>.remote.ts`), the list's `defaults` and the editor's `fields` (`<name>.svelte.ts`), and the page
   (`page.svelte`).

Columns are snake_case in migrations (`gallery_id`) and camelCase in queries (`galleryId`).

### Rules

- A remote function (`*.remote.ts`) is a public endpoint: anyone can call it, whatever page it's used on. Start each
  with `await assertRole('admin')` or `assertUser()` from `@ampatspell/tiny/server`, unless it's public on purpose. A
  public one returns only what anyone may see, and changes only what anyone may change. `src/tiny/validate.ts` guards pages, not remote
  functions.
- A migration that has run doesn't run again, so editing it changes nothing. While developing, undo the latest with
  `npx tiny rollback --yes` (what its `down` drops goes with its data), edit it, then run `npx tiny types`. One that's
  already deployed stays as it is: add another.
- A running dev server runs a new migration as soon as it's written, so write `up` and `down` in one go.
- Don't edit `src/tiny/database.ts` (`npx tiny types` writes it), `src/tiny/tiny.d.ts` or anything in `.tiny`.
- `npx tiny purge`, `restore` and `backup` delete, replace or upload the app's data: ask before running them.
- The first user to sign up becomes the admin: leave that to the person you work for.

### Running `npx tiny`

- Give a generator its name: without a terminal there's nothing to ask in, so it fails without one.
- Without a terminal, a generator keeps the files the app already has, and lists them at the end. `--overwrite` replaces
  them, the app's changes included, so only use it on files nobody has edited.
- Afterwards, run the app's formatter, then `npm run check`.
