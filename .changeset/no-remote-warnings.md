---
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny': minor
---

Tiny no longer warns of remote functions anyone can call, or of pages whose queries reject some who may see them, and `tiny check` no longer fails on that: it got ordinary code wrong too often. A remote function still has to assert who calls it, with `await assertRole('admin')`, and nothing checks that it does.

`@public` and `@guarded` in the comments above them no longer mean anything, and can be taken out.
