---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
---

Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry, from `onError` in the app's `src/tiny/config.ts` (`defineTiny()`), which the backend loads on the server and in the browser. Each error is logged first, as before, then given to it:

- on the server, `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made: `createTinyServer()`, `createFiles()` and `createUsers()` take an `onError`;
- in the browser, a page's unknown errors, from `handleError` in the new `@ampatspell/tiny/client`, and the events' own. The plugin gives an app without `src/hooks.client.ts` one that exports that `handleError`.

The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.
