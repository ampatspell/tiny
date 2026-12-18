---
'@ampatspell/tiny-cli': minor
---

The users resource from `tiny generate users` shows that an email is already used beside its field. An app that has the resource shows it in the page's header, or in "Add new", above the fields, until it has `knownErrors` and calls `createUser` and `saveUser` in `this.withKnownErrors()`, as the template's `users.svelte.ts` does.
