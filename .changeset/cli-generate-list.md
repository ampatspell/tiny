---
'@ampatspell/tiny-cli': minor
---

`tiny generate list [name]` adds a list resource, as `tiny generate single` adds a single one: the playground's new
`list`, each `list` replaced by the name, with its migration, its queries, commands, editor and page in
`src/tiny/resources/<name>/`, and its entry in `src/tiny/resources.ts`. Then it migrates and writes the types.
