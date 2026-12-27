---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

Breaking: an item added to an array field has an `id` from the start, made in the browser. `handleArrayChanges`' `added` gets it with the item's values: store that one, instead of one from `createId()`. A photo added to a `FilesGrid` then stays selected once it's saved. A gallery's photos are saved again without failing when a save's reply got lost.
