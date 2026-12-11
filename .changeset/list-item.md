---
'@ampatspell/tiny': minor
---

A list resource's `list.component` is now `list.item`, either `{ component }` or `{ fn }`: `fn` takes the item and
returns the `label` and optional `description` its sidebar row shows, with no component of its own. An app that sets
`list: { component: Item }` now sets `list: { item: { component: Item } }`.
