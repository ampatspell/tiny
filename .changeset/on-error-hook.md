---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
---

Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry: `createTinyServer()`, `createFiles()` and `createUsers()` take one, and the backend calls the one `src/tiny/server.ts` exports with `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made. Each is logged first, as before.

In the browser, the backend calls the `onError` the app's new `src/tiny/client.ts` exports, with `handleError`'s unknown errors, from `@ampatspell/tiny/client`, and the events' own. The plugin loads `client.ts` in the browser only, as `virtual:tiny/client`, and gives an app without `src/hooks.client.ts` one that exports that `handleError`.

The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.
