# @ampatspell/tiny-images

A carousel and a grid of images for an app's pages. The carousel, made with [Embla](https://www.embla-carousel.com),
shows them one at a time. They're swiped on a phone or a trackpad, dragged with a mouse, clicked on their left or right
half, or moved with the arrow keys. A package of its own, so that an app without a carousel doesn't install Embla.
`npx tiny generate galleries` installs it in an app, with photo galleries whose public page shows them in it.

It ships uncompiled `.svelte` files, which the app's Vite compiles. The images can come from anywhere, not only from
`@ampatspell/tiny`, which it uses the app's own of, for its aspect ratios.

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
| `index`     | The image it's on, from 0: change it, and the carousel jumps there                                     |
| `onSelect`  | Called with the index of each image it's moved to, for the page to follow, such as with its address    |

Its `focus()`, called through `bind:this`, gives it the focus later on, for the arrow keys to move it, without scrolling
the page to it: such as after a click in a [grid](#grid).

The space around each image is the CSS variable `--padding`, none unless it's set: on the carousel, as in
`<Carousel {images} label="Geese" --padding="20px 40px" />`, or in the styles of an element around it.

`sources` are the sizes an image is available in, narrowest first, of which the browser loads the best fit. Which that is
is worked out from the image's proportions, as if the carousel fills the window with no padding: otherwise, the browser
may load a larger size than it needs.

## Grid

Shows the same images as thumbnails, each whole in a cell of the same size, in as many columns as fit, at least two.
Clicking one can move the carousel to it:

```svelte
<script lang="ts">
  import Carousel from '@ampatspell/tiny-images/carousel/carousel.svelte';
  import Grid from '@ampatspell/tiny-images/grid/grid.svelte';

  let { images } = $props();
  let index = $state(0);
  let carousel = $state<Carousel>();

  let onPick = (picked: number) => {
    index = picked;
    carousel?.focus();
  };
</script>

<div style="height: 100dvh">
  <Carousel bind:this={carousel} {images} label="Geese" {index} onSelect={(selected) => (index = selected)} />
</div>
<Grid {images} label="All geese" onSelect={onPick} />
```

| Prop          | What it is                                                                    |
| ------------- | ----------------------------------------------------------------------------- |
| `images`      | The images, as the carousel takes them. Include a size around 400 pixels wide |
| `label`       | The grid's name, for screen readers                                           |
| `aspectRatio` | The cells', an `AspectRatio` (below). `'3x2'` unless given                    |
| `onSelect`    | Called with the index of the image that's clicked                             |

`AspectRatio`, from `@ampatspell/tiny/utils/aspect-ratio`, is `'3x2'`, `'4x3'`, `'2x3'`, `'3x4'` or `'1x1'`.

The space between the images is the CSS variable `--gap`, `15px` unless it's set.

## Images of files

In an app with tiny, `files.asImages` makes the images of uploaded files' thumbnails: see
[Images of files](https://github.com/ampatspell/tiny/blob/main/backend/docs/files.md#images-of-files).
