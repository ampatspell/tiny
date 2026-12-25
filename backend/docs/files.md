# Files

Who may upload files, the thumbnails made of them, and images of them for an app's pages.

## Uploads

`files.upload(file)` from `@ampatspell/tiny/files.svelte`, which the editors' file fields are saved with, sends the file
to `/_public/files`. Only signed-in users may upload, and by default not `visitor`s, as anyone can sign up as one: a 401
for no one signed in, a 403 for another role. `uploads` in `roles.ts` names the roles that may instead, besides `admin`,
which always may:

```ts
// src/tiny/roles.ts
export default defineRoles(() => ({ roles: ['editor', 'member'], uploads: ['visitor', 'editor'] }));
```

Anyone may load a file that's uploaded, by its id. For uploads by anyone, such as with a public form, write a remote
function that checks what it's given, and stores it with `getFiles().saveFile(file)`.

## Thumbnails

`inside(width, height)` fits an image inside `width` × `height` as WebP, never enlarged. A thumbnail is made when an
image is uploaded, or, wrapped in `lazy()`, when it's first read: its variant has its planned content type and
dimensions from the upload on (a pixel off, at times, until it's made), and a `size` of `null` until it's made. Keep
`preview`'s thumbnail eager, and make the large ones few pages show lazy:

```ts
// src/tiny/thumbnails.ts
export default defineThumbnails(() => ({
  types: {
    '400x400': inside(400, 400),
    '2048x2048': lazy(inside(2048, 2048)),
  },
  preview: '400x400',
}));
```

## Images of files

`files.asImages` makes images of rows with an `id` and a `file`, as `getFiles().attach` returns them, each with the sizes
it's available in: what the carousel and the grid of
[`@ampatspell/tiny-images`](https://github.com/ampatspell/tiny/blob/main/images/README.md) show.

```ts
import { files } from '@ampatspell/tiny/files.svelte';

let images = $derived.by(() => {
  return files.asImages(gallery.files, {
    thumbnails: ['400x400', '1024x1024', '2048x2048'],
    alt: (row) => row.name,
  });
});
```

- `thumbnails` are the names of the [thumbnails](#thumbnails) to use: ones that show the same, not a cropped one beside a
  whole one. A row whose file has none of them is left out.
- `alt` is what a row's image shows, for screen readers.
- Each image has its `id`, `alt`, `sources`, the `{ url, width, height }` of each thumbnail, narrowest first, and the
  `row` it's of: `images[index]?.row.name` is the name of the one that's shown.

The public page of [galleries](https://github.com/ampatspell/tiny/tree/main/cli/templates/galleries) is made so.
