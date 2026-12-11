import type { FileThumbnail, FileThumbnails } from '@ampatspell/tiny-server';

export type ThumbnailsOptions<T extends FileThumbnails> = {
  /** The variant a file's `url` is of: `original` or one of the thumbnails. Files without it use `original`. @default 'original' */
  preview?: 'original' | (keyof T & string);
};

/**
 * The app's thumbnails, made of each image uploaded, keyed by variant name (letters, digits, `-` and `_`; not
 * `original`). The default export of `src/tiny/thumbnails.ts`:
 *
 *   export default defineThumbnails(
 *     {
 *       '400x400': inside(400, 400),
 *     },
 *     { preview: '400x400' },
 *   );
 *
 * `tiny scaffolds bootstrap` sets it up: adds the file if there is none, and registers its thumbnails, so `Tiny.Thumbnail` has
 * their names.
 */
export const defineThumbnails = <const T extends FileThumbnails>(
  thumbnails: T,
  options: ThumbnailsOptions<NoInfer<T>> = {},
) => {
  return {
    /** Made of each image uploaded (on the server). */
    thumbnails,
    /** The variant a file's `url` is of (in the backend). */
    preview: options.preview ?? 'original',
  };
};

/** The app's thumbnails, as `defineThumbnails()` returns them. */
export type ThumbnailsDefinition<T extends FileThumbnails = FileThumbnails> = ReturnType<typeof defineThumbnails<T>>;

/**
 * A thumbnail that fits the image inside `width` × `height`, keeping its proportions and never enlarging it, as WebP:
 *
 *   '400x400': inside(400, 400),
 */
export const inside = (width: number, height: number): FileThumbnail => {
  const process: FileThumbnail['process'] = (image) => {
    return image.resize(width, height, { fit: 'inside', withoutEnlargement: true }).webp();
  };
  return { process };
};
