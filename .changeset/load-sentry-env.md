---
'@ampatspell/tiny-sentry': minor
'@ampatspell/tiny-cli': minor
---

`loadSentryEnv(mode)`, from `@ampatspell/tiny-sentry/vite`, reads what `sentrySourceMaps()` is given from `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`, in `.env` or the environment: `sentrySourceMaps(loadSentryEnv(mode))`. `tiny generate sentry` adds it to the Vite config.
