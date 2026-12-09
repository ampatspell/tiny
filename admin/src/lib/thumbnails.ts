import type { FileThumbnails } from '@tiny/server';

/**
 * The app's thumbnails, made of each image uploaded, keyed by variant name (letters, digits, `-` and `_`; not
 * `original`). The default export of `src/tiny/thumbnails.ts`:
 *
 *   export default defineThumbnails({
 *     small: { process: (image) => image.resize(400, 400, { fit: 'inside' }).webp() },
 *   });
 *
 * `tiny bootstrap` sets it up: adds the file if there is none, and registers its thumbnails, so `Tiny.Thumbnail` has
 * their names.
 */
export function defineThumbnails<const T extends FileThumbnails>(thumbnails: T): T {
  return thumbnails;
}
