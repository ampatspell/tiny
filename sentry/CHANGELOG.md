# @ampatspell/tiny-sentry

## 0.38.0

### Minor Changes

- 9172555: Add `@ampatspell/tiny-sentry`: `reportToSentry({ dsn })` is an `onError` for `src/tiny/errors.ts` that reports each error to Sentry, or a server that takes its events, such as rustrak, errors only, with `@sentry/node` on the server and `@sentry/browser` in the browser; `undefined` without a `dsn`. `sentrySourceMaps({ url, authToken, project })`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps to it, matched by debug id; nothing without all three.
