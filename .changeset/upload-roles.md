---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Uploading files takes a signed-in user with a role other than `visitor`: until now anyone could, signed in or not. An app chooses the roles with `uploads` in `src/tiny/roles.ts`, such as `defineRoles(['editor'], { uploads: ['visitor', 'editor'] })`; `admin` always may.

An app whose visitors upload files has to name `visitor` there.
