---
'@ampatspell/tiny-cli': minor
---

`tiny generate single [name]` adds a single resource: the playground's `single`, each `single` replaced by the name,
with its migration, its query, command, editor and page in `src/tiny/resources/<name>/`, and its entry in
`src/tiny/resources.ts`. Then it migrates and writes the types.
