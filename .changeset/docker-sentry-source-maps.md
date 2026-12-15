---
'@ampatspell/tiny-cli': minor
---

`tiny generate docker`'s `Dockerfile` and `docker-compose.yml` pass `SENTRY_URL`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` to the build, for an app that uploads its source maps with `sentrySourceMaps()`, from the shell or the `.env` beside it.
