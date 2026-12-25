---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`defineRoles()`, `defineThumbnails()` and `defineEvents()` take a function, as `defineResources()` and `defineEmails()` do: `defineRoles(() => ({ roles: ['editor'], signUp: false }))`.
