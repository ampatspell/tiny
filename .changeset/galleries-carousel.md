---
'@ampatspell/tiny-cli': minor
---

`tiny generate galleries`: the public page shows the photos one at a time, to swipe through, and uses the `1024x1024` and `2048x2048` thumbnails too. It installs `@ampatspell/tiny-embla`, whose gallery shows them. Each photo has an address, `/galleries/<permalink>/<index>`. The page is now `src/routes/galleries/[permalink]/[[index]]/+page.svelte`: if you run it again in an app that has it as `[permalink]/+page.svelte`, delete that one.
