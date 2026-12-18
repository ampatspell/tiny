# @ampatspell/tiny-images

A carousel for an app's pages, made with [Embla](https://www.embla-carousel.com): it shows images one at a time. They're
swiped on a phone or a trackpad, dragged with a mouse, clicked on their left or right half, or moved with the arrow keys.
A package of its own, so that an app without a carousel doesn't install Embla. `npx tiny generate galleries` installs it
in an app, with photo galleries whose public page shows them in it.

It ships uncompiled `.svelte` files, which the app's Vite compiles. It doesn't import `@ampatspell/tiny`: the images can
come from anywhere.

## Carousel

It fills the element it's in, so give that a height:

```svelte
<script lang="ts">
  import Carousel, { type CarouselImage } from '@ampatspell/tiny-images/carousel/carousel.svelte';

  let images: CarouselImage[] = [
    {
      id: '1',
      alt: 'A goose',
      sources: [
        { url: '/goose-1024.webp', width: 1024, height: 683 },
        { url: '/goose-2048.webp', width: 2048, height: 1365 },
      ],
    },
  ];
</script>

<div style="height: 100dvh">
  <Carousel {images} label="Geese" />
</div>
```

| Prop        | What it is                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| `images`    | The images, each with an `id`, its `alt` for screen readers, and its `sources` (below)                 |
| `label`     | The carousel's name, for screen readers                                                                |
| `autofocus` | Takes the focus when shown, so the arrow keys work before it's clicked: for a page that's all carousel |
| `index`     | The image it's on, from 0: change it, and the carousel moves there                                     |
| `onSelect`  | Called with the index of each image it's moved to, for the page to follow, such as with its address    |

The space around each image is the CSS variable `--padding`, none unless it's set: on the carousel, as in
`<Carousel {images} label="Geese" --padding="20px 40px" />`, or in the styles of an element around it.

`sources` are the sizes an image is available in, narrowest first, of which the browser loads the best fit. Which that is
is worked out from the image's proportions, as if the carousel fills the window with no padding: otherwise, the browser
may load a larger size than it needs.

In an app with tiny, `files.asImages` makes them of uploaded files' thumbnails: see
[Images of files](https://github.com/ampatspell/tiny/blob/main/backend/README.md#images-of-files).
