---
'@ampatspell/tiny-cli': minor
---

`tiny generate docker`'s `docker-compose.yml` passes every variable in the `.env` beside it on to the app, where each had to be named, has a healthcheck, gives the app time to shut down, and limits the container's log. Its `Dockerfile` installs `curl` for the healthcheck, so replace both files together. Variables set only in the shell no longer reach the app, only the build. It needs Docker Engine 25 and Docker Compose 2.24, or later.
