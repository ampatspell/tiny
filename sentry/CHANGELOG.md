# @ampatspell/tiny-sentry

## 0.53.0

### Minor Changes

- f85a285: The package comes with its `CHANGELOG.md`.

## 0.52.0

### Minor Changes

- eb793f5: `sentry(mode)`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps with `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`, in `.env` or the environment. `tiny generate sentry` adds it to the Vite config. It is `sentrySourceMaps(loadSentryEnv(mode))`: `loadSentryEnv()`, also new, reads the three.

## 0.51.0

No changes in this release.

## 0.50.0

No changes in this release.

## 0.49.0

No changes in this release.

## 0.48.0

No changes in this release.

## 0.47.0

No changes in this release.

## 0.46.0

No changes in this release.

## 0.45.0

No changes in this release.

## 0.44.0

No changes in this release.

## 0.43.0

No changes in this release.

## 0.42.0

No changes in this release.

## 0.41.0

No changes in this release.

## 0.40.0

### Minor Changes

- 24ca782: What's logged of backups and restores has a scope, `[tiny] backup`, and so does what `@ampatspell/tiny-sentry` logs, `[tiny] sentry`, as the database's and the files' lines have.
- bf7767f: `reportToSentry()` no longer logs where errors are reported to, or that they aren't, as the app builds: only as its server starts.

## 0.39.0

### Minor Changes

- 2baabe1: `reportToSentry()` logs where the server reports errors to as it starts, or that it doesn't, without a `dsn` or with one that isn't valid, then each error reported. One that couldn't be, as the server it's sent to rejects it or doesn't respond, is logged too, in the browser as well.

## 0.38.0

### Minor Changes

- 9172555: Add `@ampatspell/tiny-sentry`: `reportToSentry({ dsn })` is an `onError` for `src/tiny/errors.ts` that reports each error to Sentry, or a server that takes its events, such as rustrak, errors only, with `@sentry/node` on the server and `@sentry/browser` in the browser; `undefined` without a `dsn`. `sentrySourceMaps({ url, authToken, project })`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps to it, matched by debug id; nothing without all three.
