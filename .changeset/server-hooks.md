---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

`deliverEmail`, `onSignedUp` and `onError` are found in a build whichever module loads first. When the app's code imported `src/tiny/server.ts` itself, such as in a `+server.ts`, a build could miss its hooks: `sendEmail()` rejected, and `onSignedUp` wasn't called. The same went for `src/tiny/errors.ts`, if it imports the backend, and for all of `src/tiny/emails.ts`, if an email's component does. `server` and `emails` from `@ampatspell/tiny/server` are now `getServer()` and `getEmails()`, to be called inside a function: `getServer().api`.
