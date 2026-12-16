---
'@ampatspell/tiny-cli': minor
---

Fix `tiny generate message`'s `saveMessage`, which anyone could call, signed in or not: only admins and editors can save the message.

An app that has the message already has to make the change itself, in `src/tiny/resources/message/message.remote.ts`. Import `assertUser` from `@ampatspell/tiny/server`, and start `saveMessage` with:

```ts
await assertUser(({ role }) => {
  return role === 'admin' || role === 'editor' || 'Only admins and editors can save the message';
});
```
