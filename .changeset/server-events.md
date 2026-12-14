---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Server-pushed events over SSE. The server's `events` sends to a user (`send`), a role (`sendToRole`) or everyone
(`broadcast`); the backend serves them at `/_public/events`, as `getEvents()` from `@ampatspell/tiny/server`, and
`useEvent()` from `@ampatspell/tiny/events/events.svelte` listens. One tab per browser connects and passes events on to
the others. A user changed or deleted gets `user-did-change` and refreshes who is signed in; an editor's save
broadcasts `did-save`, so other devices refresh too; admins get `user-did-sign-up`, for the app to listen for: the `users`
template refreshes its list on it. The app's `src/tiny/events.ts`
(`defineEvents()`, copied by `tiny generate bootstrap`, and registered in `tiny.d.ts`) types its events and says
whether visitors who aren't signed in connect too. `createId()` from `@ampatspell/tiny-server/id` no longer imports
`node:crypto`, so the browser can load it too.
`@ampatspell/tiny/broadcast.svelte` moves to `@ampatspell/tiny/events/broadcast.svelte`.
