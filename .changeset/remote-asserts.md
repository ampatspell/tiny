---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

In dev and in the build, warn of remote functions anyone can call: those that don't assert who is signed in, and of an `assertUser()`, `assertRole()` or `assertId()` that isn't awaited, in any server code, which then stops no one, and can end the server.

Mark one that's meant for anyone with `@public` in the comment above it, such as `getMessage`, `getGalleryByPermalink` and the daily's `get…Photos`, which apps have from `tiny generate`.
