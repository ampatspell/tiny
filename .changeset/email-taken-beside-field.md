---
'@ampatspell/tiny-cli': minor
---

The users resource from `tiny generate users` shows that an email is already used beside its field. An app that has the resource shows it in the page's header, or in "Add new", above the fields, until it wraps `createUser` and `saveUser` in `this.withErrors()`, as the template's `users.svelte.ts` does.
