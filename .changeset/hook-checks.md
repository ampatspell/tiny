---
'@ampatspell/tiny': minor
---

A hook that's neither a function nor `undefined`, such as `export const onError = {}`, stops `createTiny()` with an error that names it, instead of failing once it's called. The README gives the signatures of the hooks an app exports, `onSignedUp`, `deliverEmail` and `onError`.
