import type { Any } from './utils/utils';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Tiny {
    /**
     * Filled in by the app's `src/tiny/tiny.d.ts` (`tiny scaffolds bootstrap` copies it), with what it defines in `src/tiny`:
     *
     *   interface Register {
     *     // `createTiny()`'s `database.db`: the app's tables and the server's (`tiny types`)
     *     db: import('./database').DB;
     *     // `Thumbnail`: `original` and these thumbnails' names
     *     thumbnails: typeof import('./thumbnails').default;
     *     // `Role`: the default roles and these
     *     roles: typeof import('./roles').default;
     *   }
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    export interface Register {}

    /** A file's variant: `original` or one of the app's thumbnails; any name until thumbnails are registered. */
    export type Thumbnail = Register extends { thumbnails: { thumbnails: infer T } }
      ? 'original' | (keyof T & string)
      : Any;

    /** A user's role: the default ones (`visitor`, `admin`) and the app's. */
    export type Role = Register extends { roles: { roles: readonly (infer R extends string)[] } }
      ? R
      : import('@ampatspell/tiny-server').DefaultRole;
  }
}
