---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
---

`tiny restore` replaces the app's data with a backup from S3: it downloads and checks it, and the app swaps it in as it next starts, which the command asks a production app to do right away. What it replaced is kept for a week, for `tiny restore --undo`. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile` now sets, an app that can't open its database waits for that instead of exiting, so its container stays up to run the command in.
