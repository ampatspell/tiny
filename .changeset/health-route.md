---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

`/_public/health` responds with 200 if the app can read its database, else 503, for a healthcheck such as Docker's. It reports to `onError` when it starts failing. `DatabaseService` has `check()`.
