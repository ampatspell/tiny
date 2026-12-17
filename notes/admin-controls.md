# Review notes: the admin's controls

Branch `admin-controls`. Delete this file before merging: it's in a commit of its own.

Every control in the admin is now a real button, link or input with a name. Before, icon buttons had no name, and
dropdowns, dates, calendar days, the file field and markdown's Format and Preview were clickable `div`s, which the
keyboard, screen readers and coding agents couldn't use.

## To decide

1. **The button reset reaches apps' own buttons.** It's in [tiny.scss](../backend/src/lib/tiny.scss) and applies to
   every `<button>` in the admin, including ones in an app's own admin components. A component's scoped styles still
   win, but a button that relied on the browser's look loses it.
2. **The reset has three rules you didn't ask for:** `background: none`, `color: inherit` and `text-align: inherit`.
   Without them, what used to be a `div` gets the browser's grey background and centered text.
3. **`Icon` with both `route` and `onClick` now ignores `onClick`.** Before, it was a link that also called it. Nothing
   in this repo passes both, but [icon.svelte](../backend/src/lib/icon.svelte) is a public export.
4. **The color field shows no focus.** Its input can be reached with Tab and is named by its label, but it's
   transparent, so nothing shows that it's focused. That was so before this branch too.

## What to read closely

- [icon.svelte](../backend/src/lib/icon.svelte): a link with `route`, a button with `onClick`, otherwise a `div`. A
  disabled field accessory is now really disabled; before, it only looked it.
- [label.svelte.ts](../backend/src/lib/label.svelte.ts): a tooltip's label, as a context. A `Button` or clickable `Icon`
  inside one is named by it, unless it has its own `label` or, for a `Button`, shows text.
- [dropdown/content/item.svelte](../backend/src/lib/dropdown/content/item.svelte): the button behind dropdowns, their
  options and dates.
- [file/file.svelte](../backend/src/lib/file/file.svelte): the clickable area is a button inside the field, and the
  field around it still takes dropped files. Also fixes "Choose an file".
- [fields/container.svelte](../backend/src/lib/fields/container.svelte): in a half-width field, a long error is cut
  short instead of the label. Its full text is in its `title`.
- [CLAUDE.md](../CLAUDE.md): your rule on component styles, and a note that `//` comments in them break the published
  CSS.

The other files add a label or pass a name along.

## How controls are named

| Control                 | Name                                        |
| ----------------------- | ------------------------------------------- |
| Dropdown, date          | `Status: Draft`, `Date: 2026-12-24`         |
| The same, with no value | `Date: None`                                |
| File field              | `File: up.png`, or `File: Select an image`  |
| Calendar day            | `2026-12-24`                                |
| Icon button             | The same as its tooltip, such as `Sign out` |
| Preview                 | `Back`, `Forward`, `Reload`, and `Path`     |

## Checked

In a new SvelteKit app set up with `tiny`, with the package installed from a tarball:

- `npm run flc` here and `tiny check` there pass, the production build included.
- After the reset moved to `tiny.scss`: editing and saving a post, discarding changes, the calendar and its month list,
  the file popup, and signing out and in. All by the controls' names, with no browser errors.
- Before it moved: adding a post with an image, Format, and the keyboard (Enter opens a dropdown, Tab reaches its
  options, Escape closes it, Cmd+Enter saves).

## Not checked

- The color field in a browser.
- A real screen reader: names were read from the browser's accessibility tree.
- Any browser but Chrome.
- The playground: the checks ran in the generated app.

## Left as it is

- The calendar's days are each a Tab stop. Arrow keys don't move between them.
- "Toggle sidebar" doesn't say whether the sidebar is open.

## The docs commits

- **Seeing it in a browser**, in [agents.md](../backend/agents.md): how an agent opens a running app, signs in, finds
  controls by name and cleans up after. It relies on the names this branch adds. I followed it as written in the trial
  app, which showed that a new row's button is `Add`, not `Save`.
- **README links** now go to GitHub, as relative ones break once installed from npm. All 57 lead to a file, folder and
  heading in this branch, and no wording changed. Those to files that are new since the last push work once `main` is
  pushed. `CLAUDE.md` has the rule.
- **Tailwind**, in [tiny's README](../backend/README.md#tailwind): how to use it in an app's pages. It only documents
  what works today; no styles changed. Tailwind in the admin is left for another day.
- **CLAUDE.md** has two more rules: restart `npm run dev` after changing `server`, and `void` a query's refresh.
- **Notes for later** are in [open.md](open.md) and [decisions.md](decisions.md), no longer in Claude's memory. Unlike
  this file, they stay after merging.
