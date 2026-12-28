---
'@ampatspell/tiny-sentry': minor
'@ampatspell/tiny-cli': minor
---

`sentry(mode)`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps with `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`, in `.env` or the environment. `tiny generate sentry` adds it to the Vite config. It is `sentrySourceMaps(loadSentryEnv(mode))`: `loadSentryEnv()`, also new, reads the three.
