# @ampatspell/tiny-images

A gallery for an app's pages, made with [Embla](https://www.embla-carousel.com): it shows images one at a time. They're
swiped on a phone or a trackpad, dragged with a mouse, clicked on their left or right half, or moved with the arrow keys.
A package of its own, so that an app without a gallery doesn't install Embla. `npx tiny generate galleries` installs it
in an app, with photo galleries whose public page shows them in it.

It ships uncompiled `.svelte` files, which the app's Vite compiles. It doesn't import `@ampatspell/tiny`: the images can
come from anywhere.

## Gallery

It fills the element it's in, so give that a height:

```svelte
<script lang="ts">
  import Gallery, { type GalleryImage } from '@ampatspell/tiny-images/gallery.svelte';

  let images: GalleryImage[] = [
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
  <Gallery {images} label="Geese" />
</div>
```

| Prop        | What it is                                                                                            |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `images`    | The images, each with an `id`, its `alt` for screen readers, and its `sources` (below)                |
| `label`     | The gallery's name, for screen readers                                                                |
| `padding`   | Pixels around each image: `20`, or `{ horizontal: 40, vertical: 20 }`. `0` unless given               |
| `autofocus` | Takes the focus when shown, so the arrow keys work before it's clicked: for a page that's all gallery |
| `index`     | The image it's on, from 0: change it, and the gallery moves there                                     |
| `onSelect`  | Called with the index of each image it's moved to, for the page to follow, such as with its address   |

`sources` are the sizes an image is available in, narrowest first, of which the browser loads the best fit. Which that is
is worked out from the padding and the image's proportions, as if the gallery fills the window: in a smaller one, the
browser may load a larger size than it needs.

In an app with tiny, `files.asImages` makes them of uploaded files' thumbnails: see
[Images of files](https://github.com/ampatspell/tiny/blob/main/backend/README.md#images-of-files).
