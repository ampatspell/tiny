---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny': minor
---

Users have an optional full name: `fullName` on what `getUsers()` returns and who is signed in (`null` without one), and an option of `addUser` and `updateUser`, where blank or `null` removes it. The users resource from `tiny generate users` edits it.

Its column is added by the migration that adds `users`, which a database from before this version has run already, so it wouldn't get it, and no one could sign in. Before starting the updated app, run `alter table users add column full_name text` on `.tiny/database.sqlite`, or delete the data with `npx tiny purge`.
