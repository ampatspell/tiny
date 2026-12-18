---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

An `error()`'s `code` can be one of the app's own, such as `permalink-taken`: `isErrorCode()` and `hasErrorCode()` take it too. `isUniqueViolation()`, from `@ampatspell/tiny/server`, tells whether what the database threw is a unique index failing. In `@ampatspell/tiny-server`, it's a function of its own, no longer the database service's.
