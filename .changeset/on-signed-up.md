---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`onSignedUp` exported from an app's `src/tiny/server.ts` is called once a user has signed up themselves, with
`{ user, event }`: typed `OnSignedUp`, from `@ampatspell/tiny/server`. Signing up waits for it, and if it throws, logs
the error and signs the user up anyway. `tiny generate bootstrap`'s `server.ts` tells how to export it.
