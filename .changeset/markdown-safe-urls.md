---
'@ampatspell/tiny': minor
---

Markdown leaves out URLs that could run a script: `[x](javascript:…)` rendered as a link that did when clicked, on public pages too. A link's URL may be relative, `http:`, `https:`, `mailto:` or `tel:`, and an image's relative, `http:`, `https:` or `data:`. If your app renders markdown by people you don't trust, update. A component that takes a URL still has to check it in its `schema`.
