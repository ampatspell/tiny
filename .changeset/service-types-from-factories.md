---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-vite': minor
---

The server's services take their types from what creates them: `UsersService`, `AuthService`, `DatabaseService` and
`FilesService` are `ReturnType` of `createUsers()`, `createAuth()`, `createDatabase()` and `createFiles()`, and
`TinyServer` of `createTinyServer()`, as are the backend's `ThumbnailsDefinition` and `RolesDefinition`. Interfaces
that aren't merged into are types. A migration `tiny migration` adds is an arrow, `export const up = async (db) => {}`.
