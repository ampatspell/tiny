---
'@ampatspell/tiny-cli': minor
---

`tiny generate`'s `bootstrap`, `docker`, `sentry`, `message`, `galleries` and `users` take `--overwrite`, which replaces the app's files without asking. Without a terminal to ask in, they list the files they kept, and where the template's are. A file that's the same as the template's isn't asked about.
