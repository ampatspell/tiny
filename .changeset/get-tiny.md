---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

`createTiny()` from `@ampatspell/tiny/server` is now `getTiny()`, as it doesn't make another each time: the first call opens the database and runs the migrations, and each one after gives the same. An app with a `src/hooks.server.ts` of its own changes the name there.
