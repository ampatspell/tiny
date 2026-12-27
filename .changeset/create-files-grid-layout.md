---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`createFilesGridLayout()`, from `files-grid/layout.svelte`, creates a `FilesGridLayout`, and `tiny generate galleries` uses it: `readonly layout = createFilesGridLayout({ field: getter(() => this.fields.record.files) })`.
