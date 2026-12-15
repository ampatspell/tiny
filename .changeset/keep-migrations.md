---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
---

`BACKUP_KEEP_MIGRATIONS`, an environment variable, sets how many copies of the database made before migrations are kept in `.tiny/backups`, by the app and by `tiny migrate`, `rollback` and `types`: 5 without it. With one that isn't a whole number, 1 or more, the app doesn't start. `createTinyServer()` and `openDatabase()` take it as `keepBackups`.
