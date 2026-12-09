import type { Any } from './utils/utils';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Tiny {
    /**
     * Filled in by the app's `src/tiny/tiny.d.ts` (`tiny bootstrap` writes it), with what it defines in `src/tiny`:
     *
     *   interface Register {
     *     // `createTiny()`'s `database.db`: the app's tables and the server's (`tiny types`)
     *     db: import('./database').DB;
     *     // `Thumbnail`: `original` and these thumbnails' names
     *     thumbnails: typeof import('./thumbnails').default;
     *   }
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    export interface Register {}

    /** A file's variant: `original` or one of the app's thumbnails; any name until thumbnails are registered. */
    export type Thumbnail = Register extends { thumbnails: { thumbnails: infer T } }
      ? 'original' | (keyof T & string)
      : Any;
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
