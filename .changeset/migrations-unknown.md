---
'@ampatspell/tiny-server': minor
---

An app starts on a database that a newer build has migrated, so the previous build can be deployed again: migrations that have run but that the build doesn't have are logged and left alone, where they used to stop it from starting.
