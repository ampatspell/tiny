---
'@ampatspell/tiny': minor
---

`dist` ships declaration maps (`.d.ts.map`) pointing to the package's `src/lib`, so an editor's go-to-definition on an
import from `@ampatspell/tiny` opens its source, `.ts` or `.svelte`, instead of a `.d.ts`.
