---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

A `FilesGrid` shows which photos keep the form from being saved. When a save fails, it selects the first photo with an error, unless the selected one has one, and scrolls to it. `grid/file.svelte` tints a photo red given `hasError`, as `tiny generate galleries` does: `<File … hasError={item.hasError} />`. An array's items and the fields have `hasError`, whether they show an error.
