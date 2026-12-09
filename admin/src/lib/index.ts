import type { Any } from './utils/utils';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Tiny {
    /**
     * Filled in by the app's `src/tiny/tiny.d.ts` (`tiny bootstrap` writes it), so `Thumbnail` has its
     * thumbnails' names:
     *
     *   interface Register {
     *     thumbnails: typeof import('./thumbnails').default;
     *   }
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    export interface Register {}

    /** A file's variant: `original` or one of the app's thumbnails; any name until thumbnails are registered. */
    export type Thumbnail = Register extends { thumbnails: infer T } ? 'original' | (keyof T & string) : Any;
  }
}

export type FileData = {
  id: string;
  name: string;
  variants: {
    id: string;
    identifier: Tiny.Thumbnail;
    contentType: string;
    width: number | null;
    height: number | null;
    size: number;
  }[];
};

export type VariantData = FileData['variants'][number];
