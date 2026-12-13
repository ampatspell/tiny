---
'@ampatspell/tiny-cli': minor
---

`tiny generate docker`'s `docker-compose.yml` passes on `RESEND_API_KEY` and `EMAIL_FROM`, from the shell or the `.env`
beside it, and its `.dockerignore` keeps `.env` out of the image.
