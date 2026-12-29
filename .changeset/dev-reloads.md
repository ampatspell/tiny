---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

In dev, saving a file that tiny's server is made with, such as `src/tiny/thumbnails.ts` or `emails.ts`, no longer leaves the server from before running beside the new one, with its event streams, background jobs, hourly tidying and database. It's stopped as the new one opens, as when the app shuts down, and its database is closed 10 seconds later.
