---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

The build's warnings of remote functions say where each is used, on which pages or only in the admin. It also warns of those marked `@public` that only the admin uses, and of queries on pages that some they reject may see, by the app's `validate.ts`, such as an admin's query on a page open to anyone.

Mark a query its pages only call for those it's for with `@guarded` in the comment above it.
