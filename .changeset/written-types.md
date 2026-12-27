---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

The types of what tiny's functions return are written out, with their docs: the server's services (`FilesService`, `UsersService`, `AuthService`, `EventsService`, `DatabaseService`), `TinyServer`, `Settings`, `RolesDefinition`, `ThumbnailsDefinition`, `EventsDefinition`, `RenderedEmail`, and markdown's `Markdown` and `MarkdownResult`. New are `TinyServices`, the services `createTinyServer()` makes, and `ParseOptions`, what markdown's `parse` takes.

What an app defines in `src/tiny` is a `*Definition`, one type for what's given and what's returned: `Email` is now `EmailDefinition`, `MarkdownComponent` is `MarkdownComponentDefinition`, `MarkdownOptions` is `MarkdownDefinition`, and `ThumbnailsOptions` is `ThumbnailsDefinition`, whose `preview` is optional: `defineThumbnails()` returns it as it's given.
