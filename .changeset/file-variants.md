---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

A remote file's `variant.named()` always returns the variant, as it throws without it, so `named('2048x2048').url` needs no `?.`. `variant.find()` returns `undefined` instead of throwing, in place of `named()`'s second argument. A local file's `variant.forSize()` is removed. `RemoteFile`, its `RemoteFileVariant` and `LocalFile` are classes.
