---
'@ampatspell/tiny-cli': minor
---

`tiny generate daily [name]` adds a daily resource, a photo a day, made from the playground's `daily`: its migration,
queries, commands, editor and sidebar item, its public page in `src/routes/<name>/+page.svelte`, and its entry in
`resources.ts`. A resource the CLI registers brings along the imports its entry uses, and the thumbnails check no
longer misses a quoted name, such as `'400x400':`
