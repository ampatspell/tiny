---
'@ampatspell/tiny-cli': minor
---

The users resource from `tiny generate users` shows that an email is already used beside its field. An app that has the resource already shows it above the fields, unless it wraps `createUser` and `saveUser` in `this.withErrors()`, as the template's `users.svelte.ts` does.
