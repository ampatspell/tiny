# @ampatspell/tiny-images

## 0.53.0

### Minor Changes

- f85a285: The package comes with its `CHANGELOG.md`.

### Patch Changes

- Updated dependencies [7843e87]
- Updated dependencies [a26456e]
- Updated dependencies [2caf892]
- Updated dependencies [2caf892]
- Updated dependencies [9b8f57f]
- Updated dependencies [024b6e3]
- Updated dependencies [f85a285]
  - @ampatspell/tiny@0.53.0

## 0.52.0

### Minor Changes

- 9f049ed: Components, and the page `tiny generate daily` makes, no longer use what Svelte 5.63 warns is deprecated: `class:` directives, now an object in `class`, and `{@const}`, now `{const … = $derived(…)}`.
- 80cbbc1: Editors show docs for the props of the carousel and the grid, and for `SignInOptions`, `TinyOptions` and `tiny()`.

### Patch Changes

- Updated dependencies [ff60c39]
- Updated dependencies [7bd9ac4]
- Updated dependencies [d5ab7c1]
- Updated dependencies [f8820dd]
- Updated dependencies [12665f0]
- Updated dependencies [5e40295]
- Updated dependencies [9f049ed]
- Updated dependencies [5baac3f]
- Updated dependencies [3b3d4bb]
- Updated dependencies [800b1fb]
- Updated dependencies [5ee884b]
- Updated dependencies [596b61a]
- Updated dependencies [155151c]
- Updated dependencies [af50c72]
- Updated dependencies [35cdf96]
- Updated dependencies [2ad64e6]
- Updated dependencies [efe9a3b]
- Updated dependencies [19b83a6]
- Updated dependencies [4849aca]
- Updated dependencies [5a8768c]
- Updated dependencies [7bd9ac4]
- Updated dependencies [79dc27a]
- Updated dependencies [1b99e97]
- Updated dependencies [3d94853]
- Updated dependencies [d20a25c]
- Updated dependencies [7bd9ac4]
- Updated dependencies [4b09802]
- Updated dependencies [346c817]
- Updated dependencies [5aa4726]
- Updated dependencies [59b78d0]
- Updated dependencies [0c8772c]
- Updated dependencies [91d0136]
- Updated dependencies [e093f6c]
- Updated dependencies [faa9d5b]
- Updated dependencies [363b45c]
- Updated dependencies [c1cbe02]
- Updated dependencies [3befd85]
- Updated dependencies [8445d4b]
- Updated dependencies [d3a4b56]
- Updated dependencies [5733981]
- Updated dependencies [be1ce41]
- Updated dependencies [7bd9ac4]
- Updated dependencies [8bf786e]
- Updated dependencies [890e07a]
- Updated dependencies [e2b03a9]
- Updated dependencies [1c4fef0]
- Updated dependencies [c753702]
- Updated dependencies [d6c0c4c]
- Updated dependencies [0698f9d]
- Updated dependencies [80cbbc1]
- Updated dependencies [c36f469]
- Updated dependencies [59b78d0]
- Updated dependencies [cf3f65d]
- Updated dependencies [4628cd4]
- Updated dependencies [1e0af56]
- Updated dependencies [dccae9d]
- Updated dependencies [95130f4]
- Updated dependencies [7bd9ac4]
- Updated dependencies [dcd3354]
- Updated dependencies [2111dbe]
- Updated dependencies [ef10a42]
- Updated dependencies [c305ab7]
- Updated dependencies [5b42b58]
- Updated dependencies [cb33ccb]
- Updated dependencies [3485aeb]
  - @ampatspell/tiny@0.52.0

## 0.51.0

### Patch Changes

- Updated dependencies [ae629e1]
- Updated dependencies [15da59e]
- Updated dependencies [76f629a]
- Updated dependencies [7b004fa]
  - @ampatspell/tiny@0.51.0

## 0.50.0

### Minor Changes

- bc9d758: Add `focus()` to the carousel, called through `bind:this`: it gives it the focus, for the arrow keys to move it.

  `tiny generate galleries`: on the public page, the arrow keys move the carousel after a photo is clicked in the grid.

### Patch Changes

- Updated dependencies [d25cf26]
- Updated dependencies [5de7546]
- Updated dependencies [82ee826]
- Updated dependencies [cd69ccc]
- Updated dependencies [6fd63f4]
- Updated dependencies [4f8c71e]
- Updated dependencies [d1cd1f3]
  - @ampatspell/tiny@0.50.0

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
