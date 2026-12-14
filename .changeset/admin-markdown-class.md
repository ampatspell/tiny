---
'@ampatspell/tiny': minor
---

Markdown in the admin renders in `.tiny-markdown`, not `.markdown`, so an app's `.markdown` styles, loaded by its root
layout, don't reach the admin's previews.
