---
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-server': minor
---

`tiny rollback` undoes the app's latest migration with its `down`, once confirmed (or with `--yes`), having backed up the database: for changing a migration while developing it. The server has `rollbackDatabase()`, and `DatabaseService` `latestMigration()` and `rollback()`.
