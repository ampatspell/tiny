---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-server': minor
---

`tiny()` logs everything the server does by default, as with `logging: true`: queries with their values, except for password hashes, file operations, events and requests, in dev and in production. `logging: false` turns it off, and `logging: { http: true }`, for one, logs only requests.
