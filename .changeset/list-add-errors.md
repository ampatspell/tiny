---
'@ampatspell/tiny': minor
---

When a list's `add` fails, a popup beside "Add new" says why, as a form does: an `error()`'s `reason` or `message`, or "Something went wrong". It used to reach only the console. One that isn't an `error()` goes to `onError` too.
