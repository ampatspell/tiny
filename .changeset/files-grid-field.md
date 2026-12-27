---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

Breaking: `createFilesGridLayout()` always takes a `field`, and `FilesGrid` always shows the grid: leave it out for a new item in the editor's component, with `editor.isNew`, as the `galleries` template does.
