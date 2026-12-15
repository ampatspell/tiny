---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-vite': minor
---

Merge the app's `src/tiny/roles.ts`, `events.ts`, `thumbnails.ts`, `validate.ts` and `emails.ts` into one `src/tiny/config.ts`: `export default defineTiny({ roles, events, thumbnails, validate, emails, onError })`, from the new `@ampatspell/tiny/config`, each field optional and made with the helper its file used (`defineRoles()`, `defineEvents()`, …). The backend loads it on the server and in the browser as `virtual:tiny/config`, in place of `virtual:tiny/roles`, `/events`, `/thumbnails`, `/validate` and `/emails`; in the browser, the plugin loads the email components as empty ones, so they don't ship there. `src/tiny/tiny.d.ts` registers it as `config`, in place of `thumbnails`, `roles`, `events` and `emails`. `markdown.ts` and `resources.ts` stay files of their own.

The old files are no longer read: move each one's default export into `config.ts`, under its field, and rerun `tiny generate bootstrap` for the new `tiny.d.ts` (it adds a `config.ts` too, if the app has none). `tiny generate email` adds its email to `config.ts`'s `emails`.

`defineThumbnails()` takes one object, `{ types, preview }`: the thumbnails by variant name as `types`, in place of its first argument, and `preview` beside them, in place of its second.

`logging` moves from `tiny({ logging })` in the Vite config to `config.ts`, as `logging: true` or `{ database, files }`; `virtual:tiny/logging` is gone.
