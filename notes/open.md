# Open

What's still to do or decide, as of 2026-12-17. Remove each once it's done.

## Releasing what's on main

`main` has commits that aren't pushed or released, with fixes to who may save the message (in the playground) and upload
files (in the packages), and the limits and sessions of signing in (in both). In this order:

1. Release the packages.
2. Push `main`, which deploys the playground.

The playground installs tiny from npm. Pushed before the release, it would still let anyone signed up upload files, and
editors couldn't save the message, as 0.41.0's `assertRole` checks only the first role it's given.

Before 2, the deployed playground's database needs the message's `text_color`: it was added to `create_message`, which
has run there already and won't again, and without it the index page fails. Run
`alter table message add column text_color text not null default '#000000'` there, or purge its data.

## Tailwind

- In the admin, put off. The `all: revert` in `backend/src/lib/tiny.scss` keeps it out. An app gets past that with
  `@import 'tailwindcss' important;`.

## To review

- **The warnings about remote functions**, before the release: `remotes.ts`, `remote-warnings.ts`, `remote-uses.ts` and
  `remote-viewers.ts` in `vite/src`, about 700 lines. A false warning fails `tiny check`, and a missed one gives false
  confidence. Try them on code unlike the templates': asserts in wrappers, re-exported functions, queries used through a
  component.
- **The first hour with tiny**: in a blank app, have a fresh agent do a real task, such as "add events with a date and a
  public page", with only what the package ships, and see where it gets stuck. `backend/agents.md` was checked step by
  step, but never that way.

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
