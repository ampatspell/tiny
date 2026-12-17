---
'@ampatspell/tiny-cli': minor
---

The users resource from `tiny generate users` empties a user's "New password" once it's saved: it kept it, with Save still shown. An app that has the resource already can add `this.fields.record.password.rollback();` after `await saveUser(…)` in `src/tiny/resources/users/users.svelte.ts`.
