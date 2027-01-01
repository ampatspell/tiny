# Open

What's still to do or decide, as of 2026-12-28. Remove each once it's done.

## A website for tiny

A landing page, guides, the docs and generated API docs, with tiny's design. Most of it is built, and
waits for a release: [website.md](website.md) has where it stands and what's next.

## Tiny's UI outside the admin

An app's own pages can be in `tiny.svelte` ([pages.md](../backend/docs/pages.md), and why in `decisions.md`). Left:

- To decide: navigation, which has only the admin's items.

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

They're built, in the branch `jobs` (2026-12-31), and wait for a release: why they're as they are is in
`decisions.md`. Next, in this order:

1. Go through the loose ends: each is either done or dropped.
2. Release.

### Loose ends

- `BACKUP_EVERY_HOURS` can't set a time of day, only hours: a backup can't be made each night at 03:00, as another job
  can with `{ day: '03:00' }`. It has to stay a variable, for the reasons in `decisions.md`.
- To decide: whether how many crashes in a row make a job fail, 3 (`MAX_CRASHES` in `server/src/jobs/index.ts`), can
  be set. It's more of a safety limit than a setting.
- A prop with a default in the job's `props` still has to be given to `startJob()`. Leaving it out would work as it
  runs, but `job()` needs a second type for it, of what the schema takes.
- The Vite plugin's `tiny({ timezone })` also takes a full date and time, such as `2026-01-01T00:00Z`, as UTC:
  `Temporal` does.
- The admin's jobs haven't been tried on a narrow screen, or in dark colors.

### Release

1. The full check once more, with everything above in.
2. Merge `jobs` into `main`.
3. `npm run version`, which commits by itself.
4. `npm run release`, which publishes to npm and pushes: a published version can't be replaced.

## An app's own services

Let an app add services of its own beside tiny's (`database`, `files`, `users`, `auth` and `events`), and give them to
its jobs too: a job's `run` is given only tiny's.

- To decide: where an app defines them, how its remote functions get them, and how their types reach a job's `run`.

## Jobs when data moves between instances

A restore stops or cancels the jobs in the data it swaps in that hadn't ended (`server/src/jobs/restored.ts`), as what
they do may have been done since. `tiny restore --from`, which moves data to another instance, does too. When an app
moves to a new server for good, nothing else runs those jobs, so emails still to be sent never are, unless each is
started by hand.

- To decide: whether it needs an option that leaves the jobs in the target's database as they are, so they go on there.
  Only safe once the instance the data is from has stopped, or both run them.

## `tiny generate users` copies the resource

It should just add the backend's own, `users: users()` from `@ampatspell/tiny/resources/defined/users/users`, to
`resources.ts`, as `emails` and `jobs` do. Now it copies a whole resource into the app (`cli/templates/users`), so a
later fix only reaches new apps. The copied files go from the template, and `cli/README.md` and `backend/docs/access.md`
change with it, as does the decision of 2026-12-31 in `decisions.md` that it goes on copying.

- To decide: what an app that extends the `users` table or their screen starts from then, as the copy is for that now.

## What taking a resource out of the admin doesn't do

Removing a resource from `src/tiny/resources.ts`, or hiding it with `isHidden`, only changes what the admin shows. It
doesn't turn off what's behind it: background logic, such as jobs, still runs, and remote functions can still be called.
The docs have to make that clear. `backend/docs/resources.md` only says that a hidden resource's screens still open by
URL.

## Hooks

Of tiny's, which `src/tiny/server.ts` and `errors.ts` export, and SvelteKit's, in `src/hooks.server.ts` and
`src/hooks.client.ts`.

What a tiny hook is given doesn't show: `export const onError = reportToSentry(…)` doesn't say, nor does the type check
catch a wrong one. `getTiny()` throws on a hook that isn't a function (2026-12-21), but only as the app starts. Left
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
`hooks.server.ts` that never calls `getTiny()`.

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

## Ternaries in older code

New code has no ternary operator, nor `&&` to pick a value, since 2026-12-30 (`CLAUDE.md`). Code from before still has
some 240 ternaries in its scripts, most in `backend`, `cli` and `server`, and more in Svelte's markup: expand them to
`if`s with early returns, or `run(() => { … })` where a value is set.

## Short items

Moved from `TODO.md` as they were written there:

- Organize cli commands
- useBusy use
- Compare with blank svelte project
- Figure out what claude did with sidebars
