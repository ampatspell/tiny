# @ampatspell/tiny-images

## 0.49.0

### Minor Changes

- 37db936: The gallery is now a carousel: import `Carousel` from `@ampatspell/tiny-images/carousel/carousel.svelte` instead of `Gallery` from `@ampatspell/tiny-images/gallery.svelte`. Its images' type is `CarouselImage`, instead of `GalleryImage`. The space around each image is the CSS variable `--padding`, instead of the `padding` prop and its `GalleryPadding` type: `--padding="50px"`, not `padding={50}`.
- 0b084be: Add `@ampatspell/tiny-images/grid/grid.svelte`, a grid of thumbnails. The carousel now jumps to a changed `index`, instead of scrolling through the images on the way.

  `tiny generate galleries`: the public page has the grid below the carousel, which jumps to the photo that's clicked. Each gallery has an aspect ratio, the one most of its photos have, chosen in a dropdown, for the cells of that grid and of the one in the admin. If you run it again in an app that has galleries, keep your migration, and add the column in a new one: `aspect_ratio`, `text`, not null, with `3x2` as its default.

### Patch Changes

- Updated dependencies [0b084be]
- Updated dependencies [0b084be]
- Updated dependencies [0b084be]
  - @ampatspell/tiny@0.49.0

## 0.48.0

### Minor Changes

- 8a8ddbf: Rename `@ampatspell/tiny-embla` to `@ampatspell/tiny-images`. In an app that has it, such as from `tiny generate galleries`, run `npm uninstall @ampatspell/tiny-embla && npm install @ampatspell/tiny-images`, and import the gallery from `@ampatspell/tiny-images/gallery.svelte`.

## 0.47.0

### Minor Changes

- 00b02a7: Add `@ampatspell/tiny-embla`, a gallery for an app's pages, made with Embla Carousel: its images are swiped, also on a trackpad, dragged, clicked through, or moved with the arrow keys.
