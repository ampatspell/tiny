---
'@ampatspell/tiny': minor
---

Markdown renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`,
under `.tiny-backend`, so the app's pages get none of it; an app's own styles can `@use` it and change what they want
after it.
