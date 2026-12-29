---
'@ampatspell/tiny': minor
---

An app's own pages, outside `/_admin`, can use tiny's UI: wrap them in `@ampatspell/tiny/tiny.svelte`, in a layout. `docs/pages.md` shows how. They can't be zoomed on a phone, as the admin can't, unless it has `isZoomDisabled={false}`.

Public for them now: `createFields` (`fields/index.svelte`), for a form without an editor, `form/header.svelte`, `form/actions.svelte`, `input.svelte`, `checkbox.svelte`, `card.svelte`, `dropdown/basic/dropdown.svelte`, `dropdown/basic/content.svelte`, `dropdown/content/clickable.svelte`, `useFloaters` (`floating/floaters/model.svelte`), `floating/position`, `floating/tooltip.svelte` and the dashboard's light and dark switch, `button/specific/theme.svelte`. `FilesGrid` works outside the admin too.
