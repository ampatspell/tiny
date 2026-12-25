---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

Breaking: `defineRoles()`, `defineThumbnails()` and `defineEvents()` take a function, as `defineResources()` and `defineEmails()` do.

- `defineRoles(['editor'], { signUp: false })` is `defineRoles(() => ({ roles: ['editor'], signUp: false }))`. `roles` can be left out, for only the default ones.
- `defineThumbnails({ types, preview })` is `defineThumbnails(() => ({ types, preview }))`.
- `defineEvents<Events>({ anonymous: true })` is `defineEvents<Events>(() => ({ anonymous: true }))`. `defineEvents<Events>()` stays as it is.
