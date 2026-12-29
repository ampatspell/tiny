---
'@ampatspell/tiny': minor
---

An app's own pages, outside `/_admin`, can use tiny's UI: wrap them in `@ampatspell/tiny/tiny.svelte`, in a layout. `docs/pages.md` shows how. They can't be zoomed on a phone, as the admin can't, unless it has `isZoomDisabled={false}`.

Public for them now: `createFields` (`fields/index.svelte`), for a form without an editor, `form/header.svelte`, `form/actions.svelte`, `input.svelte`, `checkbox.svelte`, `card.svelte`, `dropdown/basic/dropdown.svelte`, `dropdown/basic/content.svelte`, `dropdown/content/clickable.svelte`, `useFloaters` (`floating/floaters/model.svelte`), `floating/position`, `floating/tooltip.svelte`, and what's in the dashboard's header: the light and dark switch, `button/specific/theme.svelte`, the signed-in user's email and role, `page/accessories/user.svelte`, and the space between them, `page/accessories/spacer.svelte`, which can have a line, `hasLine`. `FilesGrid` works outside the admin too.
