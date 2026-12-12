---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny': minor
---

Lazy thumbnails: a thumbnail with `lazy: true` and a `plan` is made when it's first read instead of when an image is
saved. Its variant has its planned content type and dimensions from the start, and a `size` of `null` until it's made.
`inside()` plans what it makes, and `lazy(inside(2048, 2048))` makes it lazy. `file_variants.size` is now nullable.
