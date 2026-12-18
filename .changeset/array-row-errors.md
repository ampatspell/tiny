---
'@ampatspell/tiny': minor
---

An error about an `array` field's row shows on that row. An `error()` thrown in `handleArrayChanges()` gets the change's `index`, and an editor's `knownErrors` finds the row with the field's `itemForChange(error.body.index)`, to return one of its fields, or `{ item }` for the row as a whole, its `rejection`.
