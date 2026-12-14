---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

A list resource's sidebar is a `ResourceList` subclass, from `@ampatspell/tiny/resources/list.svelte`, given as its
`list.model`; a resource's editor is now its `edit.model`, not `edit.editor`. The list holds the resource's `items` and
says how each row shows its item, by a `label` function or a row `component` given `{ list, item }`, in place of
`list.item`'s `{ fn }` and `{ component }`. A list's `defaults`, a new item's data, replace `edit.defaults`, its
`frontend` the resource's `frontend` option, and its `add` the editor's `add`. `ResourceList<I, D>` takes `D`, what
the resource's editor edits, for its `defaults`. `ResourceListItemProps<I, L>` is exported from `list.svelte` now.
`tiny generate list`, `daily`, `galleries` and `users` add a list class, such as `GalleriesList`.
