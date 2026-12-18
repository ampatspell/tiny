---
'@ampatspell/tiny-images': minor
'@ampatspell/tiny-cli': minor
---

The gallery is now a carousel: import `Carousel` from `@ampatspell/tiny-images/carousel/carousel.svelte` instead of `Gallery` from `@ampatspell/tiny-images/gallery.svelte`. Its images' type is `CarouselImage`, instead of `GalleryImage`. The space around each image is the CSS variable `--padding`, instead of the `padding` prop and its `GalleryPadding` type: `--padding="50px"`, not `padding={50}`.
