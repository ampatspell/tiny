# Plan: server-pushed events (SSE)

Push events from the server to the signed-in user, to all users with a role (such as all admins), or to everyone.

This builds on what is already there: the `BroadcastChannel` in `backend/src/lib/broadcast.svelte.ts`,
`users.onDidChange` in `server/src/users/index.ts`, and the `query.live` version of `getCurrentUser` that was tried and
then dropped (103a620 → d5b835c).

## 1. Transport: one SSE route, not `query.live`

- Add a backend route at `backend/src/routes/_public/events/+server.ts`, served the way `_public/files` is. Its `GET`
  returns a `ReadableStream` with `content-type: text/event-stream`, `cache-control: no-cache` and
  `x-accel-buffering: no`, so nginx doesn't buffer it.
- Each event is written as `event: <type>` plus `data: <json>`. Every ~25 s it sends a `: ping` comment so proxies don't
  close an idle connection. It unregisters the connection when `request.signal` aborts or the stream is cancelled.
- Why not `query.live`: it opens a stream for each query instance, which is the thing that was just backed out of. One
  stream that carries every event fits better, and `EventSource` reconnects by itself.

## 2. The server's bus: `createEvents()` in `server`

- Add `server/src/events/index.ts`, an in-memory registry of connections: `{ id, userId, role, send, close }`.
  `createTinyServer` returns it as `events`, next to `users` and `auth`.
- API:
  - `send(userId, type, data)` sends to every connection that user has open.
  - `sendToRole(role, type, data)` covers "all admins".
  - `broadcast(type, data)` sends to everyone, anonymous visitors included.
  - `connect({ userId, role })` returns a stream for the route.
- It works in one process only. That's fine with SQLite and adapter-node, but the README should say so.

## 3. Wiring in `backend`

- In `backend/src/lib/server/index.ts`, add `events` to the `Tiny` type, to `App.Locals`, and as `getEvents()`
  alongside `getUsers()`. Code outside a request reaches it through `(await createTiny()).events`, which background
  jobs will need.
- The route reads the user with `getVerifiedToken()` when the connection opens and stores their id and role on it. No
  one signed in means an anonymous connection, which only gets broadcasts.
- A connection's identity can go stale:
  - **Server side:** subscribe to `users.onDidChange`. When a user is changed or deleted, send them a
    `user-did-change` event and then close their connections. They reconnect with whatever their token says now.
  - **Client side:** reconnect when `getCurrentUser()`'s user id or role changes, which covers sign-in, sign-out and
    renew.

## 4. Client: `backend/src/lib/events.svelte.ts`

- Use a class with `$state` fields (such as `isConnected`) and a lazy singleton like `useBroadcastChannel()`, browser
  only.
- It provides `on(type, listener)`, which returns an unsubscribe function, and an `onEvent(type, fn)` helper that
  unsubscribes in an `$effect`'s cleanup.
- **One connection per browser, not per tab.** adapter-node speaks HTTP/1.1, where browsers allow 6 connections per
  origin. Each admin tab already has two documents (the page and its preview iframe), so per-tab streams would hit that
  limit fast. The fix:
  - The tabs elect a leader with `navigator.locks.request('tiny-events', …)`.
  - Only the leader opens the `EventSource`, and it relays events over the existing `tiny` `BroadcastChannel`.
  - When the leader tab closes, its lock is released and another tab takes over.
  - All tabs share the cookie, so they share the user too.

## 5. Typing

- Add an events map to `Tiny.Register`, as `db` is now, so the app declares its own events, for example
  `{ 'order-paid': { id: string } }`.
- `send`, `broadcast` and `on` then infer the type of `data` from the event's name. Until an app registers any, events
  are `Record<string, unknown>`.

## 6. First uses, to prove it works

1. **`user-did-change`** (to that user): runs `getCurrentUser().refresh()`. This brings back what the live query did,
   without a stream per query.
2. **`did-save`** (broadcast): runs `refreshAll()` on other devices too, not just in other tabs as the
   `BroadcastChannel` does now.
3. **`user-did-sign-up`** (to admins): optional, to try `sendToRole`.

## 7. Docs and housekeeping

- Update the server and backend READMEs.
- Add one `minor` changeset.
- Tick "Server-pushed events" in `TODO.md`.
- Run `npm run flc`.

**Check it by:** opening the admin in two browsers, changing a user's role in one, and seeing the other react. Then
open 10 tabs and confirm the network panel shows a single `events` request.

## Open decisions

1. **Anonymous connections:** should the public site connect too (so `did-save` live-refreshes visitors), or only
   signed-in users?
2. **Leader tab:** include it from the start (recommended), or start with one connection per tab and add it later?
3. **Why `query.live` was dropped:** if it was something besides having many streams (a proxy, dev reloads), it may
   affect SSE too.
