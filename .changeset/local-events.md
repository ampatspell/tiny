---
'@ampatspell/tiny': minor
---

`useEvents().emit()` sends an event to this browser's tabs only, the one that emits included, over the broadcast
channel rather than the server: such as from `/_admin` to the app's pages open beside it. `useEvent()` listeners get it
as they would one the server sent.
