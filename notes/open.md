# Open

What's still to do or decide, as of 2026-12-16. Remove each once it's done.

## The admin-controls branch

Not merged yet, on purpose.

## Releasing what's on main

`main` has 16 commits that aren't pushed or released, with fixes to who may save the message (in the playground) and
upload files (in the packages). In this order:

1. Release the packages.
2. Push `main`, which deploys the playground.

The playground installs tiny from npm. Pushed before the release, it would still let anyone signed up upload files, and
editors couldn't save the message, as 0.41.0's `assertRole` checks only the first role it's given.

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
- Once an editor is made an admin while they're at `/_admin`, where they had no access, it stays at "Your role has
  changed" until the page is loaded again, though the token is renewed. Seen in Chrome on 2026-12-17; older than the
  sessions.

## Names for the admin's controls

To bring back in a branch of its own, for the keyboard, screen readers and coding agents. It was built, then taken out
to keep `admin-controls` small:

- `dd9e2cf`: fields' labels name their inputs (`inputId`), and focus them when clicked.
- `23ee5d9`: `aria-label`s on icon buttons, dropdowns, dates, files and calendar days, which become real buttons.
- `8a2c022`: icon buttons are named by the tooltip they're in (`setLabel` and `useLabel`).

Revert the commits that took them out, the latest first: "Take the names of fields' inputs back out", then `4f58242`.
That brings back their changesets and the guide's step on finding controls by name too.
Drop what `admin-controls.md`, one of those changesets, says of long errors: that was taken out on its own.

Left to do there: arrow keys between the calendar's days, which are each a Tab stop, and "Toggle sidebar" saying whether
the sidebar is open.

## Small things in the admin

- After saving only a new password in the users resource, the field keeps it and Save stays.
- The discard popup says "Sure you want discard all your changes?", without its "to":
  `backend/src/lib/resources/editor/button/discard.svelte`.
- The color field shows no focus, as its input is transparent, and wasn't checked in a browser.
