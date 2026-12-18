---
'@ampatspell/tiny-cli': minor
---

Galleries from `tiny generate galleries` have a permalink each: adding or saving one with another's says so beside its field. Any number can have a blank one. Two could share a permalink, and its page then showed only one of them.

An app that has the galleries resource stays as it is. To have it too, add a migration that makes the unique index as the template's `create_galleries.ts` does, once no two galleries share a permalink, and follow the template's `galleries.remote.ts` and `galleries.svelte.ts`.
