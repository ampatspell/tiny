---
'@ampatspell/tiny-cli': minor
---

`tiny generate sentry` sets an app up to report its errors to Sentry, or a server like it: installs `@ampatspell/tiny-sentry`, adds `src/tiny/errors.ts` and `SENTRY_DSN` in `src/env.ts`, and `sentrySourceMaps()` in the Vite config, which uploads a production build's source maps.
