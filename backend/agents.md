# Building with tiny

For coding agents working on an app that embeds `@ampatspell/tiny`. It's about the version installed. Paths are from the
app's folder. Tiny is probably newer than what you know: look things up in the installed packages rather than guess.

What the app adds to tiny is in `src/tiny`. The admin is at `/_admin`.

## Where to look

- `node_modules/@ampatspell/tiny/README.md`: what an app defines in `src/tiny`, and Tailwind. Beside it,
  `node_modules/@ampatspell/tiny/docs` (`docs/` below) has a file for each topic, which the README's table lists:
  `server.md` (hooks, remote functions), `jobs.md` (background jobs), `resources.md`, `fields.md`, `pages.md` (tiny's
  components on the app's own pages), `models.md` (classes with reactive state, and their options), `access.md`,
  `files.md`, `emails.md`, `markdown.md`, `theme.md`, `modules.md` (`server.ts` and `errors.ts`), `events.md` and
  `running.md`.
- The READMEs of `tiny-cli` (commands), `tiny-server` (database, migrations, files, backups) and `tiny-vite` (options),
  in their folders beside `tiny`'s. Links between the packages go to GitHub's latest: read the installed file instead,
  so `…/main/server/README.md` is `node_modules/@ampatspell/tiny-server/README.md`, and `…/main/backend/docs/fields.md`
  is `node_modules/@ampatspell/tiny/docs/fields.md`.
- `node_modules/@ampatspell/tiny-cli/templates/galleries`: a whole resource to follow, with validation, file uploads, an
  array of rows in a table of their own, and a public page.
- `node_modules/@ampatspell/tiny/src/lib`: the source.

The admin is light or dark: color what the app adds to it with tiny's tokens, such as `var(--tiny-color)`, or with
`light-dark()`. See Light and dark in tiny's README. To change the tokens themselves, run `npx tiny generate theme`:
`docs/theme.md`.

## Adding what the admin edits

`node_modules/@ampatspell/tiny/docs/guides/getting-started.md` does all of this for a list of posts, code included.

1. Start with a generator: `npx tiny generate list <name>` for many rows, `single <name>` for one, or a ready-made one
   (`npx tiny generate --help`). It adds the table's migration, the resource in `src/tiny/resources/<name>` and its
   entry in `src/tiny/resources.ts`, then migrates.
2. Add its columns. The new table has only an `id`, and its migration has already run: before there's any data, undo
   it with `npx tiny rollback --yes`, write the columns into it, then run `npx tiny types`. Do so before generating the
   next one, as `rollback` undoes only the latest. See [Migrations](#migrations).
3. Follow each column through: the query that selects it and the valibot schemas of the create and save commands
   (`<name>.remote.ts`), the list's `defaults` and the editor's `fields` (`<name>.svelte.ts`), and the page
   (`page.svelte`). Which fields there are, and what each takes, is in `docs/fields.md`; what an editor reads only as
   it's made, and what has to be `$derived`, in `docs/resources.md`. An error the commands throw about one field, such
   as a value that's taken, goes in the editor's `knownErrors`: see Why a save failed in `docs/fields.md`.
4. A new item's id comes from the browser: the create command takes it as `IdSchema`, calls `assertNewId()` before the
   insert, and stores it, as the generated one does. See `docs/resources.md`.

## Migrations

- A migration that has run doesn't run again, so editing it changes nothing. While developing, undo the latest with
  `npx tiny rollback --yes` (what its `down` drops goes with its data), edit it, then run `npx tiny types`, which
  migrates and writes `src/tiny/database.ts`.
- One that's deployed, or whose table has data, stays as it is: add another with
  `npx tiny generate migration <description>`, write its `up` and `down`, then run `npx tiny types`.
- A running dev server runs a new migration as soon as it's written, so write `up` and `down` in one go.
- Columns are snake_case in migrations (`gallery_id`) and camelCase in queries (`galleryId`).

## Who may call what

- A remote function (`*.remote.ts`) is a public endpoint: anyone can call it, whatever page it's used on. Start each
  with `await assertRole('admin')` from `@ampatspell/tiny/server`, or with each of the roles it's for,
  `await assertRole('admin', 'editor')`. `assertUser()` lets in visitors, and anyone can sign up as one, unless
  `src/tiny/roles.ts` has `signUp: false`.
- Always `await` an assert, never `void` it or leave it bare: what follows would run for anyone, and the failed check
  ends the server. Name a function of your own that wraps one `assert…`, such as `assertEditor`, and await it too.
- One that's public on purpose, such as a public page's query, says so in the comment above it. It returns only what
  anyone may see, and changes only what anyone may change.
- `src/tiny/validate.ts` guards pages, not remote functions. A page's queries have to let in all who may see it, by
  `validate.ts`.
- Anyone may load an uploaded file by its id: what's only for some can't be kept private by being in a file.

## Hooks

- tiny's hooks are exported by `src/tiny/server.ts` (`onSignedUp`, `deliverEmail`) and `src/tiny/errors.ts` (`onError`):
  see `docs/modules.md` for what each is given. Type each with its type, `OnSignedUp`, `DeliverEmail` or `OnError`: one
  that isn't a function stops the app as it starts.
- An app's own `src/hooks.server.ts` takes the place of the one tiny's plugin gives: it calls `getTiny()`, puts
  `tiny.handle` first in `sequence()`, and exports tiny's `handleError` or calls it from its own. An app's own
  `src/hooks.client.ts` exports `handleError` from `@ampatspell/tiny/client` the same way. See SvelteKit's hooks in
  `docs/server.md`, and Errors module in `docs/modules.md`. Hooks that turn requests away let `/_public/health` through.

## Other rules

- The refreshes after a change aren't waited for: `void getPosts().refresh()`.
- A button of the app's own in an editor's header is one of its `accessories`: `docs/resources.md` has what to make it
  with, a confirmation and the page's busy state included.
- Work that outlives a request, such as an email to each subscriber, is a job in `src/tiny/jobs.ts`, which
  `npx tiny generate jobs` adds, started with `await startJob({ name, props })`, never a promise left to run: it is
  given the services, and shutting down waits for it and aborts its `signal`, which it checks between steps. For a list,
  use `steps.forEach({ name, items, key, run })`, given beside the services: it skips what's done when a job that failed
  runs again. One without props can run by itself, by its `every`: `{ hours: 24 }`, `{ day: '07:00' }` or `'start'`.
  `startJob()` takes an `at`, a `Date`, to run one later. With `retry: { hours: 1 }`, one that failed runs again, and
  with `isResumed: true`, one that a deploy cut short. Jobs run by themselves in dev too, where only emails are held
  back, not calls to other services. Tiny adds its own, `backup`, `tidy` and `thumbnails`: no other job can have those
  names.
- In the browser, read what a query has after `await query.refresh()` with `await query`: a `$derived(await …)` of it
  may still have the old value, such as in a confirmation opened right after.
- The root layout renders the pages with nothing around them, or the admin's layout breaks. The site's header, footer and
  `<main>` go in a group's layout, `src/routes/(site)/+layout.svelte`: see The app's root layout and styles in tiny's
  README.
- The app's global classes reach the admin too: keep them few, or under a class of the app's pages.
- tiny's components, such as a form or a popup, work outside the admin only in `@ampatspell/tiny/tiny.svelte`, in a
  layout: see `docs/pages.md`.
- Tailwind's classes are for the app's pages: in the admin, only some work. With Tailwind, take
  `@ampatspell/tiny/reset.scss` out of the root layout, as it overrides it: see Tailwind in tiny's README.
- Don't edit `src/tiny/database.ts` (`npx tiny types` writes it), `src/tiny/tiny.d.ts` or anything in `.tiny`.

## Running `npx tiny`

- `npx tiny purge`, `restore` and `backup` delete, replace or upload the app's data: ask before running them.
- Give a generator its name, and `npx tiny user` its email: without a terminal there's nothing to ask in, so they fail
  without.
- Without a terminal, a generator keeps the files the app already has, and lists them at the end. `--overwrite` replaces
  them, the app's changes included, so only use it on files nobody has edited.
- `generate` and `types` run the app's `format` script when they're done, which formats the whole app.

## Signing in

`npx tiny user agent@example.com` adds an admin to the development database and prints the password, to sign in with at
`/_admin`. `--role editor` gives another of the app's roles, to see what they see. The first user is always an admin,
and whoever signs up after that is a visitor: tell the person you work for, who becomes an admin with
`npx tiny user <email> --role admin` once signed up. Leave the users you didn't add as they are.

Use `@example.com` addresses for users you make up: tiny never sends those an email, it logs it. In dev it logs all
emails, but those to `devEmails`, exported from `src/tiny/server.ts`: don't add anyone there without asking.

## Seeing it in a browser

A change to a page or the admin is worth seeing run. Any browser tool you have will do. If you have none, ask the person
before adding one, such as `@playwright/cli`.

1. Use the dev server that's running, or start `npm run dev` in the background, take the address from its output, and
   stop it when you're done.
2. Sign in at `/_admin` as a user of your own (see [Signing in](#signing-in)).
3. Find controls by role and name, not by class. Text and number inputs and checkboxes are named by their field's label
   (`Name`), and dropdowns, dates, colors and files are buttons named by the label and value: `Status: Draft`,
   `Date: None`, `Image: up.png`. Icon buttons are named as their tooltips (`Add new`, `Delete`), and a calendar's days
   by date (`2026-12-24`).
4. To upload a file, click the file's button, then `Choose an image` (or `Replace image`), which opens the file chooser.
5. A click outside an open popup only closes it: press Escape first, then click `Save`, or `Add` for a new row.
6. Look for errors beside the fields, in the page's header, in the browser's console and in the dev server's output.

The data is the person's: try things on rows you add, and delete them after.

## Checking a change

Run `npx tiny check`: it formats the app, checks its types, lints and builds it, and fails if any of that does. It
replaces `build`.

It doesn't check who may call a remote function: go through those you added or changed, by
[Who may call what](#who-may-call-what). If the app has no `lint` script, nothing finds a promise that isn't awaited, an
assert's included.
