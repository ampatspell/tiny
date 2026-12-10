import type { FileThumbnails } from '@tiny/server';

export interface ThumbnailsOptions<T extends FileThumbnails> {
  /** The variant a file's `url` is of: `original` or one of the thumbnails. Files without it use `original`. @default 'original' */
  preview?: 'original' | (keyof T & string);
}

/** The app's thumbnails, as `defineThumbnails()` returns them. */
export interface ThumbnailsDefinition<T extends FileThumbnails = FileThumbnails> {
  /** Made of each image uploaded (on the server). */
  thumbnails: T;
  /** The variant a file's `url` is of (in the backend). */
  preview: 'original' | (keyof T & string);
}

/**
 * The app's thumbnails, made of each image uploaded, keyed by variant name (letters, digits, `-` and `_`; not
 * `original`). The default export of `src/tiny/thumbnails.ts`:
 *
 *   export default defineThumbnails(
 *     {
 *       small: { process: (image) => image.resize(400, 400, { fit: 'inside' }).webp() },
 *     },
 *     { preview: 'small' },
 *   );
 *
 * `tiny bootstrap` sets it up: adds the file if there is none, and registers its thumbnails, so `Tiny.Thumbnail` has
 * their names.
 */
export function defineThumbnails<const T extends FileThumbnails>(
  thumbnails: T,
  options: ThumbnailsOptions<NoInfer<T>> = {},
): ThumbnailsDefinition<T> {
  return { thumbnails, preview: options.preview ?? 'original' };
}
