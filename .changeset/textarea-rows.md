---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

A `textarea` field's `rows` can be `fill`: it takes up the height its form has left, 6 lines at least. A `Form` with `size="fill"`, as a `FilesGrid`'s are, now fills the page's height as well as its width, which such a field needs. Only a `textarea` takes `rows` now, as it did nothing for the others. `tiny generate galleries` makes a gallery's description that tall.

A markdown `textarea`'s Preview is as tall as the textarea, and scrolls, where it used to grow with its text.
