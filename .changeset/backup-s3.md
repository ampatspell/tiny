---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
---

The app backs its data up to an S3-compatible bucket: in production each day, or each `BACKUP_EVERY_HOURS`, and at any time with `tiny backup`, which also runs in a production build. Setting `S3_ENDPOINT`, `S3_BUCKET`, `S3_PREFIX`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in the environment turns it on. Each backup is a compressed copy of the database, and the uploaded files that aren't there yet; those older than `BACKUP_KEEP_DAYS`, 30 without it, are deleted. One that fails goes to `onError`.
