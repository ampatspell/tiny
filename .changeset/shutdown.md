---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

The app shuts down at once when asked to, such as on a deploy, where a browser with the events open used to hold it up for 30 seconds, or until Docker killed it: it ends its event streams, and closes the database after the last request. `createTinyServer()` resolves with `stop()` and `close()` for that, `EventsService` has `stop()`, and `FilesService`'s `thumbnails()` takes a `signal`.
