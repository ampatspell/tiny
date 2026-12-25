import type { FileThumbnail, FileThumbnails } from '@ampatspell/tiny-server';

/** What the function `defineThumbnails()` takes gives: the thumbnails, and the one a file's `url` is of. */
export type ThumbnailsOptions<T extends FileThumbnails> = {
  /** The thumbnails made of each image uploaded, keyed by variant name (letters, digits, `-` and `_`; not `original`). */
  types: T;
  /** The variant a file's `url` is of: `original` or one of `types`. Files without it use `original`. @default 'original' */
  preview?: 'original' | (keyof NoInfer<T> & string);
};

/**
 * The app's thumbnails, made of each image uploaded. The default export of `src/tiny/thumbnails.ts`:
 *
 *   export default defineThumbnails(() => ({
 *     types: {
 *       '400x400': inside(400, 400),
 *     },
 *     preview: '400x400',
 *   }));
 *
 * `tiny generate bootstrap` sets it up: adds the file if there is none, and registers its thumbnails, so `Tiny.Thumbnail` has
 * their names.
 */
export const defineThumbnails = <const T extends FileThumbnails>(cb: () => ThumbnailsOptions<T>) => {
  const { types, preview } = cb();
  return {
    /** Made of each image uploaded (on the server). */
    types,
    /** The variant a file's `url` is of (in the backend). */
    preview: preview ?? 'original',
  };
};

/** The app's thumbnails, as `defineThumbnails()` returns them. */
export type ThumbnailsDefinition<T extends FileThumbnails = FileThumbnails> = ReturnType<typeof defineThumbnails<T>>;

/**
 * A thumbnail that fits the image inside `width` × `height`, keeping its proportions and never enlarging it, as WebP:
 *
 *   '400x400': inside(400, 400),
 *
 * It plans what it makes, so it can be `lazy()`.
 */
export const inside = (width: number, height: number) => {
  const process: FileThumbnail['process'] = (image) => {
    return image.resize(width, height, { fit: 'inside', withoutEnlargement: true }).webp();
  };
  // As sharp works it out: one shrink for both sides, the larger, never below 1. A JPEG it shrinks as it loads can come
  // out a pixel off, which the server corrects once the thumbnail is made
  const plan: NonNullable<FileThumbnail['plan']> = (originalWidth, originalHeight) => {
    const shrink = Math.max(originalWidth / width, originalHeight / height, 1);
    return {
      contentType: 'image/webp',
      width: Math.max(1, Math.round(originalWidth / shrink)),
      height: Math.max(1, Math.round(originalHeight / shrink)),
    };
  };
  return { process, plan };
};

/**
 * `thumbnail`, made when it's first read instead of when an image is uploaded. Until then its variant has the content
 * type and dimensions its `plan` gives, and no size. For thumbnails few images are shown at:
 *
 *   '2048x2048': lazy(inside(2048, 2048)),
 */
export const lazy = (thumbnail: FileThumbnail & Required<Pick<FileThumbnail, 'plan'>>) => {
  return { ...thumbnail, lazy: true };
};
