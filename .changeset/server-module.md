---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

An app's `src/tiny/server.ts` is a plain module for what its server code shares: `server` from
`@ampatspell/tiny/server` is all its exports, typed as `Tiny.Server` once `tiny.d.ts` registers it. The Vite plugin
serves it as `virtual:tiny/server`, and fails the load when the browser's code imports either. `tiny generate bootstrap`
adds one, which imports `$app/server` so that it throws on the client, and its `tiny.d.ts` registers it: rerun it to
update an app.
