# Open

What's still to do or decide, as of 2026-12-18. Remove each once it's done.

## From building a blog with only what 0.43.0 ships

A fresh agent built a blog in a blank app on 2026-12-17, posts with one or two authors who each edit their own text. Its
markdown and dropdown bugs are fixed. What's left:

- **Failed saves, adds and deletes show nothing**: the error is only in the console. With the users template, adding an
  email that's taken leaves the "Add new" floater open, without a word. Nothing catches it in
  `backend/src/lib/resources/editor.svelte.ts` or `editor/button/`. The playground's `/_admin/email-taken` reproduces a
  failed save, and [form-errors.md](form-errors.md) proposes a fix.
- **Errors that stay hidden**, to do apart from that fix (decided 2026-12-18):
  - A list's `add`, without a form to show an error in: a failed one only reaches the console
    (`backend/src/lib/resources/list/add.svelte`).
  - A photo in a `FilesGrid` that isn't selected: if one of its fields is invalid, saving stops and nothing says why.
    The grid could outline it, and select the first, so that its message shows.
  - A deleted row of an array: its fields still count in `isValid`, so deleting one with an invalid field doesn't let
    the form save.

## Waiting on SvelteKit

- A query whose `current` is read has to be held, or it may never show its result:
  https://github.com/sveltejs/kit/issues/17653. Once a release has https://github.com/sveltejs/kit/pull/17654, which
  fixes it here too, drop the README's advice.

## Sign-in and sign-up

- Emails aren't checked to be their user's, so with `onSignedUp` from `tiny generate resend`, whoever signs up with someone
  else's address has the app email them. Only how often is limited, by address.

## Small things in the admin

- Pressed with the keyboard, the file field opens its menu where the mouse last was, not by the field (`mouse()`).
- Tab leaves an open confirmation, or any other popup, for the page behind it.
- "Add new"'s popup isn't a `dialog` to screen readers, as a confirmation is, and doesn't give the focus back when it
  closes.
- A page with a split view in it has two buttons named "Toggle sidebar" on a narrow screen: the list's and its own.
- Tooltips don't open on tap, so on a phone a field's description, behind its info icon, can't be read, nor can all of an
  error that's cut off beside its label. `floating/tooltip.svelte` opens on `mouseover`, and any click closes it.
- A field's error, its description and that it's required aren't tied to its input for screen readers (`aria-invalid`,
  `aria-describedby`, `aria-required`).
- The keyboard can't reach the cells of a files grid, or the days of the large calendar (`calendar/month/grid`), which
  aren't buttons.
