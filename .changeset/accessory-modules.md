---
'@ampatspell/tiny': minor
---

An app can make buttons for its editors' `accessories`, and its own pages in the admin, as tiny makes its own:

- The header's `Button`, from `@ampatspell/tiny/header/button.svelte`: an icon, with its label in a tooltip.
- `useConfirm()`, from `@ampatspell/tiny/confirm`: asks to confirm something, in a popup.
- `useBusy()`, from `@ampatspell/tiny/busy.svelte`: keeps the page's buttons from being pressed while something runs.

The types `Fields`, `ArrayField` and `ArrayFieldItem` are exported from `@ampatspell/tiny/resources/editor.svelte`, for the props of an app's own components.

In an editor's header there's a line between them and Save, Discard and Delete.
