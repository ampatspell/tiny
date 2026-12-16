---
'@ampatspell/tiny-cli': minor
---

`tiny generate docker`'s `docker-compose.yml` no longer sets `BODY_SIZE_LIMIT`: set it in the `.env` beside it, such as `BODY_SIZE_LIMIT=100M`, or uploads over 512 KB fail.
