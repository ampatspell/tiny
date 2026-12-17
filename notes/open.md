# Open

What's still to do or decide, as of 2026-12-17. Remove each once it's done.

## Releasing 0.44.0

Before it:

- Fix the first two under [From building a blog](#from-building-a-blog-with-only-what-0430-ships): failed saves that show
  nothing, and unsaved edits that are lost. They can wait for the next version if the fix for `javascript:` links in
  markdown should be out sooner.
- `.changeset/markdown-html-lines.md` doesn't say that a tag left open at the start of a line, such as `<pre>x`, which
  vanished, now makes the whole text render its error. Add it.

Then, in this order:

1. Release the packages.
2. Update the deployed playground's database, whose migrations have run already and won't again:
   - `alter table users add column full_name text`, or no one can sign in;
   - `alter table message add column text_color text not null default '#000000'`, unless it's been done since 0.43.0, or
     the index page fails.
3. Push `main`, which deploys the playground. It installs tiny from npm, and its users resource uses `fullName`, which
   0.43.0 doesn't have: pushed before the release, it wouldn't build.

## Tailwind

- In the admin, put off. The `all: revert` in `backend/src/lib/tiny.scss` keeps it out. An app gets past that with
  `@import 'tailwindcss' important;`.

## From building a blog with only what 0.43.0 ships

A fresh agent built a blog in a blank app on 2026-12-17, posts with one or two authors who each edit their own text. Its
markdown and dropdown bugs are fixed. The rest, most serious first:

- **Failed saves, adds and deletes show nothing**: the error is only in the console. With the users template, adding an
  email that's taken leaves the "Add new" floater open, without a word. Nothing catches it in
  `backend/src/lib/resources/editor.svelte.ts` or `editor/button/`.
- **Unsaved edits can be lost**: `resources/editor/page.svelte` makes the editor in a `$derived.by`, so reactive state an
  editor reads in a plain class field, such as `isAdmin = useCurrentUser().current?.role === 'admin'`, makes a new editor
  when it changes: when anyone saves anything, as that refreshes the current user. A `$derived` field avoids it. Make the
  editor in `untrack`, or say so in the README.
- **A dropdown filled from a query** sometimes stayed empty, in up to a quarter of loads, with Svelte's `derived_inert`
  warning: with `$derived(getAuthors().current ?? [])` in an editor, and in its `effect`. Holding the query in a class
  field, `query = getAuthors()`, and deriving from its `current` always worked. The cause isn't known: tiny, SvelteKit or
  Svelte. The README has no example of it.
- **Not in the READMEs**: `useCurrentUser()` (`auth/utils.svelte`), `getter()` for a field's reactive options
  (`utils/options.svelte`), and that a path inside another in `validate.ts` can't narrow its roles: `/_admin/users` for
  admins only has to be a `path()` of its own, beside `/_admin`.
- **`validate.ts` from bootstrap** gives editors only `message`, so one who signs in at `/_admin` itself may be denied:
  read from the source, not tried.
- Two fields in a row: a validation error squashes the label until it can't be read.

Once 0.44.0 is out, update the blog to it and take out its workarounds, marked in its comments: its URL filter
(`safe-urls.ts`) and the second author's "None" item. Users' `fullName` can replace its `authors` table too.

## Sign-in and sign-up

- Emails aren't checked to be their user's, so with `onSignedUp` from `tiny generate resend`, whoever signs up with someone
  else's address has the app email them. Only how often is limited, by address.

## Small things in the admin

- Pressed with the keyboard, the file field opens its menu where the mouse last was, not by the field (`mouse()`).
- Tab leaves an open confirmation, or any other popup, for the page behind it.
- "Add new"'s popup isn't a `dialog` to screen readers, as a confirmation is, and doesn't give the focus back when it
  closes.
- A page with a split view in it has two buttons named "Toggle sidebar" on a narrow screen: the list's and its own.
- A field's error, its description and that it's required aren't tied to its input for screen readers (`aria-invalid`,
  `aria-describedby`, `aria-required`).
- The keyboard can't reach the cells of a files grid, or the days of the large calendar (`calendar/month/grid`), which
  aren't buttons.
