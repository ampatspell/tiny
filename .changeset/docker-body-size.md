---
'@ampatspell/tiny-cli': minor
---

`tiny generate docker`'s `Dockerfile` sets `BODY_SIZE_LIMIT=100M`, so that uploads over 512 KB work without a `.env` where the app is deployed. One in the `.env` wins.
