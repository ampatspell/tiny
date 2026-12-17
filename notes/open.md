# Open

What's still to do or decide, as of 2026-12-16. Remove each once it's done.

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

## Names for the admin's controls

To bring back in a branch of its own, for the keyboard, screen readers and coding agents. It was built, then taken out
to keep `admin-controls` small:

- `23ee5d9`: `aria-label`s on icon buttons, dropdowns, dates, files and calendar days. They're real buttons already.
- `8a2c022`: icon buttons are named by the tooltip they're in (`setLabel` and `useLabel`).

`4f58242` took them out. Reverting it conflicts with what's been brought back since, so take only the names from it, with
their changesets and the guide's step on finding controls by name: the labels of string and number fields name their
inputs (the `id` of `container.svelte`), and the controls are buttons, reset in `tiny.scss`. The color field's button has
no name, and a `svelte-ignore` to drop once it does.
Drop what `admin-controls.md`, one of those changesets, says of long errors: that was taken out on its own.

Left to do there: arrow keys between the calendar's days, which are each a Tab stop, and "Toggle sidebar" saying whether
the sidebar is open.

## Small things in the admin

- Pressed with the keyboard, the file field opens its menu where the mouse last was, not by the field (`mouse()`).
