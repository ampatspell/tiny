---
'@ampatspell/tiny-cli': minor
---

`tiny generate bootstrap`'s layout loads Raleway in weights 400, 600 and 700, for text, markdown's headings and bold: only 400 was, so the browser made up the rest. In an app that has the layout already, change `Raleway: {}` to `Raleway: { wght: [400, 600, 700] }` in `src/routes/+layout.svelte`.
