---
'@ampatspell/tiny-sentry': minor
---

Add `@ampatspell/tiny-sentry`: `reportToSentry({ dsn })` is an `onError` for `defineTiny()` in `src/tiny/config.ts` that reports each error to Sentry, or a server that takes its events, such as rustrak, errors only, with `@sentry/node` on the server and `@sentry/browser` in the browser; `undefined` without a `dsn`.
