---
'@ampatspell/tiny-server': minor
---

The database is backed up before it's migrated, as the app starts or with `tiny migrate`: copied to `.tiny/backups/<timestamp>-<random>.sqlite`, where the latest 5 are kept. If it can't be, nothing is migrated and the app doesn't start. `DatabaseService` has `backup()`, `executedMigrations()` and `pendingMigrations()`.
