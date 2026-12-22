# Open

What's still to do or decide, as of 2026-12-22. Remove each once it's done.

## A website for tiny, soon

To make soon, as an app built with tiny: a landing page, a getting started guide, guides for tasks such as emails and
resources, and generated API docs. To decide or do for it:

- The reference is `backend/docs`, which ships with the package: the site can render the docs of the
  `@ampatspell/tiny` it installs, so they match that release, with no copy to keep. Their links map to the site's
  pages: relative ones between the docs (`fields.md#arrays`), and `https://github.com/ampatspell/tiny/blob/main/…`
  ones to the other packages' READMEs.
- tiny's markdown needs [tables](#tables-in-markdown) to render the docs. They have no bare tags, so they parse
  otherwise. Code is highlighted.
- The docs are reference. Getting started and the task guides are new writing, for people: getting started is now in
  the root README, which doesn't ship. Decide whether guides are files in the repo, versioned with the code, or
  content edited in the site's admin.
- Every file in `backend/src/lib` is an export, 765 of them, so API docs of all of them would bury what apps use.
  Decide which modules are the API (`server`, `client`, `resources/define`, the fields, …) and generate only those,
  such as with TypeDoc over `dist`'s `.d.ts` files, which `svelte-package` writes for components too: try it first.

## Tables in markdown

Add GFM tables to tiny's markdown, for apps and for the website, whose docs have 9 tables. It parses CommonMark with
components and `~~strikethrough~~` (`backend/src/lib/markdown/parse.ts`), loaded on first use, in a chunk of its own in
the browser:

- Tables: `micromark-extension-gfm-table` and `mdast-util-gfm-table`, loaded beside strikethrough's, and their styles in
  `markdown.scss`. `_node.svelte` renders any element, so tables need nothing of their own there.
- `formatMarkdown()` (Prettier) already formats tables.

## Highlighted code, later

Highlighting is built (see `decisions.md`). Not yet:

- A pair of themes, `theme: { light, dark }`, with `defaultColor: 'light-dark()'`, which follows `color-scheme`.
- Languages of the app's own, a `.tmLanguage.json` named as a theme is, and limiting which of Shiki's load.
- A copy button, line numbers, a block's file name: the `meta` after a fence's language (` ```ts title="a.ts" `) is on
  the mdast node.

## Themes for the backend

Color the backend, the admin and its highlighted code, with a light and a dark VS Code theme, Shiki's bundled ones or
an app's own, as [theming.md](theming.md) plans. First the colors written into components become tokens, then the Vite
plugin fills the tokens from the themes.

## From building a blog with only what 0.43.0 ships

A fresh agent built a blog in a blank app on 2026-12-17, posts with one or two authors who each edit their own text. Its
markdown and dropdown bugs are fixed. What's left is the [errors that stay hidden](#errors-in-forms).

## Errors in forms

Forms show why a save failed. To see it in the playground, give a user an email, or a gallery a permalink, that another
has.

Errors that stay hidden, to do apart (decided 2026-12-18):

- A list's `add`, without a form to show an error in: a failed one only reaches the console
  (`backend/src/lib/resources/list/add.svelte`).
- A photo in a `FilesGrid` that isn't selected: if one of its fields is invalid, saving stops and nothing says why. The
  same for what a save was rejected for: then the form doesn't show it either. The grid could outline it, and select the
  first, so that its message shows. Galleries need that before they give a photo an error of its own.
- All of a grid's errors on a narrow screen: they're in its sidebar, which is hidden there until it's opened.
- A deleted row of an array: its fields still count in `isValid`, so deleting one with an invalid field doesn't let the
  form save.

What an error can't say yet:

- Which photo a failed upload was: it's the form's, as the upload runs before the command, with no `index`.
- Which row, in an array in another's rows: an error has one `index`, the inner array's.
- More than one thing from a command. `withErrors` can give a list, but `error()` has one `code` and one `index`.
- Which argument the command's schema turned down: a 400, "Bad Request", as the form's.

## Waiting on SvelteKit

- A query whose `current` is read has to be held, or it may never show its result:
  https://github.com/sveltejs/kit/issues/17653. Once a release has https://github.com/sveltejs/kit/pull/17654, which
  fixes it here too, drop the advice in `backend/docs/fields.md`.

## Background jobs

`startJob()` (2026-12-21) runs work that outlives a request, and shutting down stops it and waits for it. What it leaves
to the app:

- Keep how far it is in a table, not in memory, so that starting it again goes on from there.
- Nothing starts it again by itself: a job stopped by a restart stays stopped until something starts it.
- Once the app is shutting down, a job isn't started: the call does nothing, and nothing says so.
- Jobs that run on a schedule aren't covered: the "Background jobs" item in `TODO.md` stays open for them.
- There's no API to list the jobs running now: it would be nice to have one. Until then an app keeps its own, as the
  `sending` set in `backend/docs/server.md` does, to tell whether one is already running.

## Hooks

Of tiny's, which `src/tiny/server.ts` and `errors.ts` export, and SvelteKit's, in `src/hooks.server.ts` and
`src/hooks.client.ts`.

What a tiny hook is given doesn't show: `export const onError = reportToSentry(…)` doesn't say, nor does the type check
catch a wrong one. `createTiny()` throws on a hook that isn't a function (2026-12-21), but only as the app starts. Left
for later:

- `tiny generate sentry` writing it as a typed function, with Sentry set up once at the top level:
  `export const onError: OnError = ({ message, error, context }) => sentry?.({ message, error, context })`.
- Not `deliverEmail` the same way: a wrapper is always defined, so without Resend's settings emails would be dropped,
  where now `sendEmail()` logs them in dev and rejects in production.
- Checking the hooks' types in `tiny.d.ts` (`server: Tiny.ServerModule<typeof import('./server')>`) doesn't work:
  SvelteKit's tsconfig has `skipLibCheck`, which skips the app's `.d.ts` files too. It would need a `.ts` file.

SvelteKit's hooks files are too much magic: an app without one gets it from the Vite plugin, and one the app adds takes
its place, dropping tiny's `handle` and `handleError` unless it calls them itself. An agent, or a person, adding a
redirect doesn't know what they replaced. For now `backend/agents.md` warns of it (2026-12-21). Maybe
`tiny generate bootstrap` should write both files, with tiny's hooks in them, so they're the app's from the start and
editing one shows what's there. Then the plugin's would only be for apps bootstrapped before, or go, with a note to add
the files. To decide: whether the plugin keeps providing them, and whether it should warn about an app's
`hooks.server.ts` that never calls `createTiny()`.

## Sign-in and sign-up

- Emails aren't checked to be their user's, so with `onSignedUp` from `tiny generate resend`, whoever signs up with someone
  else's address has the app email them. Only how often is limited, by address.

## A rate limiter for other commands

Extract the rate limiter, so that other commands can use it too, such as an app's contact form or comments. It's
`createLimit` in `server/src/auth/attempts.ts`, private to signing in and up: by key, a number of free attempts, then a
wait that doubles up to a longest one, counted in memory. It throws `TooManyAttemptsError` with how long to wait, which
`auth.remote.ts` turns into a 429 with `ErrorCode.tooManyAttempts`: a command of the app's would want that too, and to
limit by the client's address (`networkOf`, which counts an IPv6 address by its network) or the signed-in user.

## The list generator's names

Fix generator naming: `--item article`, so that a list called `articles` doesn't produce `getArticlesItem` and "A
articles item". `cli/templates/list` names an item after the list, `__Name__Item` and `__name__ item`, in about 30
places, and `cli/src/commands/generate/templates.ts` replaces only `__name__` and `__Name__`: the item's name would need
placeholders of its own. "A" before it would then need to be "An" before a vowel.

## Small things in the admin

- Pressed with the keyboard, the file field opens its menu where the mouse last was, not by the field (`mouse()`).
- Tab leaves an open confirmation, or any other popup, for the page behind it.
- "Add new"'s popup isn't a `dialog` to screen readers, as a confirmation is, and doesn't give the focus back when it
  closes.
- A page with a split view in it has two buttons named "Toggle sidebar" on a narrow screen: the list's and its own.
- Tooltips don't open on tap, so on a phone a field's description, behind its info icon, can't be read, nor can all of
  an error that's cut off beside its label, or in a page's header, where little of a form's fits on a phone.
  `floating/tooltip.svelte` opens on `mouseover`, and any click closes it.
- A field's error, its description and that it's required aren't tied to its input for screen readers (`aria-invalid`,
  `aria-describedby`, `aria-required`).
- The keyboard can't reach the cells of a files grid, or the days of the large calendar (`calendar/month/grid`), which
  aren't buttons.
