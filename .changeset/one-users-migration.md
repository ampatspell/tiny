---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny': minor
---

The `user_sessions` table is added by the migration that adds `users`, not by one of its own.

A database from before 0.42.0 has run that migration already, so it wouldn't get the table, and no one could sign in. Update the app to 0.42.0 first and start it once, which adds the table, or delete the data with `npx tiny purge`. One that has run 0.42.0 is fine: it only logs, as it starts, that `20261217085109_user_sessions` has run but isn't in this build.
