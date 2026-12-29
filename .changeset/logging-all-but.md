---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
---

An object as `logging`, in `tiny()` and `createTinyServer()`, logs all but what's `false` in it: `{ database: false }` leaves out the queries. In dev, SvelteKit's own lines for requests only show with `logging: false`.
