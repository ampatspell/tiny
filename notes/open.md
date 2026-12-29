# Open

What's still to do or decide, as of 2026-12-28. Remove each once it's done.

## A website for tiny

A landing page, guides, the docs and generated API docs, with tiny's design. Most of it is built, and
waits for a release: [website.md](website.md) has where it stands and what's next.

## Highlighted code, later

Highlighting is built (see `decisions.md`). Not yet:

- A pair of themes for an app's own pages, `highlight: { theme: { light, dark } }`. The highlighter takes one, as the
  admin's code has, so it's only the option, and what a page has to do for `color-scheme`.
- Languages of the app's own, a `.tmLanguage.json` named as a theme is, and limiting which of Shiki's load.
- A copy button, line numbers, a block's file name: the `meta` after a fence's language (` ```ts title="a.ts" `) is on
  the mdast node.

## Markdown variants, later

Variants are built (see `decisions.md`). Not yet, until something needs it:

- A theme that starts from nothing: `.markdown`, and the app's rules for it, are always inside it.
- Loading a variant's components and theme only when it's used. `virtual:tiny/markdown` imports all of them, so a page
  with any markdown loads every variant's. Measure it on the website first: it would make rendering a tree async.

## Themes for the backend

The admin is light and dark, with a switch, and an app sets its colors (see `decisions.md`). Left:

- The sign-in page that one of an app's own pages shows renders on the server, which doesn't know what's picked: it may
  flash if that isn't the system's.

## Tiny's UI outside the admin

An internal app, with an admin but no public site, may want its own pages to look and work as the admin does: its forms,
fields and popups. Built and tried on 2026-12-29, then rolled back, for later. What it takes:

- The pages go in `tiny.svelte`, which has the look and the floaters, in a layout. It's exported already, and works, but
  isn't documented. A component does what a boolean, such as `tiny({ … })`'s, would: in the root layout it's for every
  page, and in a group's for some, so that an app can have a public page with a look of its own.
- In the root layout it's for the admin too, whose own only renders its children then. What's in the app's, such as a
  header, is beside the admin too, as anything in a root layout is.
- `FilesGrid` throws, as it needs the admin's preview: it has to do without one.
- To make public, with docs: `createFields` (`fields/index.svelte`), for a form without an editor; `form/header.svelte`
  and `form/actions.svelte`; `input`, `checkbox`, `card`, `floating/tooltip.svelte` and the dropdown's
  `basic/dropdown.svelte`, `basic/content.svelte` and `content/clickable.svelte`; `useFloaters` and `floating/position`.
  `decisions.md` keeps most of them private until an app needs one.
- To document: in it, a page scrolls in its `Page`, if it has one, or else the window does. Rendered on the server, it
  may flash the wide layout or the system's colors, unless the layout has `ssr = false`. A dropdown's `selected` is kept
  in `$state.raw`, as it's compared with its `items`.
- To decide: navigation, which has only the admin's items; the light and dark switch, which is only in the dashboard;
  and markdown, which has the app's styles there, and its code in one theme.

## Errors in forms

Forms show why a save failed. To see it in the playground, give a user an email, or a gallery a permalink, that another
has.

What an error can't say yet:

- Which photo a failed upload was: it's the form's, as the upload runs before the command, with no `index`.
- Which row, in an array in another's rows: an error has one `index`, the inner array's.
- More than one thing from a command. `withErrors` can give a list, but `error()` has one `code` and one `index`.
- Which argument the command's schema turned down: a 400, "Bad Request", as the form's.

## Waiting on SvelteKit

- A query whose `current` is read has to be held, or it may never show its result:
  https://github.com/sveltejs/kit/issues/17653. Once a release has https://github.com/sveltejs/kit/pull/17654, which
  fixes it here too, drop the advice in `backend/docs/fields.md`.
- The website's build can fail with "Cannot add tasks to a queue that has ended", as it did once on 2026-12-27, of many:
  build it again. `core/postbuild/prerender.js` waits for each remote function's `inputs` while its queue runs, and the
  queue ends if it's empty meanwhile. Not reported yet.

## Background jobs

`startJob()` (2026-12-21) runs work that outlives a request, and shutting down stops it and waits for it. What it leaves
to the app:

- Keep how far it is in a table, not in memory, so that starting it again goes on from there.
- Nothing starts it again by itself: a job stopped by a restart stays stopped until something starts it.
- Once the app is shutting down, a job isn't started: the call does nothing, and nothing says so.
- Jobs that run on a schedule aren't covered, and are still to do.
- There's no API to list the jobs running now: it would be nice to have one. Until then an app keeps its own, as the
  `sending` set in `backend/docs/server.md` does, to tell whether one is already running.

## Timestamps in the log

An optional timestamp for each log message, with an optional time zone for it. Off without it, as now: Docker and the
like can add their own.

- Lines are written by `createLog` in `server/src/log.ts`, but not all of them: errors go to `console.error` in
  `errors.ts` and `s3/schedule.ts`, and the backend logs an email that isn't sent by itself. They'd need it too.
- To decide: where it's set. `tiny({ logging })` is either a boolean or an object of scopes, and is part of the build,
  while a time zone may be better set where the app runs, in the environment.
- To decide: the time zone without one set, UTC or the server's own, and the format, such as ISO 8601 with its offset.
- A time zone that doesn't exist should fail as the app starts, not at the first message.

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

## An array field changed elsewhere

A field whose saved value has changed takes that one, without the unsaved edits. For an array that's all of it: when a
gallery's photos are saved in another tab or on another device, those added here and not saved yet are lost. Merging
them item by item would keep them: an added one has its `id` before it's saved too, so those just saved can be told from
those that aren't yet.

## Calendar views

Keep them, though nothing uses them yet: the month grid, `calendar/month/grid` with its pills, and
`--tiny-faded-accent-color`, which only the pills use. They're for later. The date field has `calendar/month/picker`.

## Short items

Moved from `TODO.md` as they were written there:

- Organize cli commands
- useBusy use
- Compare with blank svelte project
- Figure out what claude did with sidebars
