---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry: `createTinyServer()`, `createFiles()` and `createUsers()` take one, and the backend calls the one `src/tiny/server.ts` exports with `handleError`'s unknown errors, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made. Each is logged first, as before.
