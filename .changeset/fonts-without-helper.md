---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

`fonts.svelte` builds the Google Fonts URL itself, without `google-fonts-helper`, whose `node:fs` import made app builds
warn about modules externalized for the browser. Its `fonts` prop is now `Fonts`, exported from the component: each
family maps axis tags to the values to load (`{ wght: [400, 700] }`, or `{}` for the default), plus an optional `display`.
