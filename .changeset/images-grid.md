---
'@ampatspell/tiny-images': minor
'@ampatspell/tiny-cli': minor
---

Add `@ampatspell/tiny-images/grid/grid.svelte`, a grid of thumbnails. The carousel now jumps to a changed `index`, instead of scrolling through the images on the way.

`tiny generate galleries`: the public page has the grid below the carousel, which jumps to the photo that's clicked. Each gallery has an aspect ratio, the one most of its photos have, chosen in a dropdown, for the cells of that grid and of the one in the admin. If you run it again in an app that has galleries, keep your migration, and add the column in a new one: `aspect_ratio`, `text`, not null, with `3x2` as its default.
