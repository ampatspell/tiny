import type { Any } from './utils/utils';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Tiny {
    /**
     * Filled in by the app's `src/tiny/tiny.d.ts` (`tiny generate bootstrap` copies it), with what it defines in `src/tiny`:
     *
     *   interface Register {
     *     // `createTiny()`'s `database.db`: the app's tables and the server's (`tiny types`)
     *     db: import('./database').DB;
     *     // `Role`, `Events`, `Thumbnail` and `Emails`: the roles, events, thumbnails and emails it defines
     *     config: typeof import('./config').default;
     *     // `Server`: this module's exports
     *     server: typeof import('./server');
     *   }
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    export interface Register {}

    /** A file's variant: `original` or one of the app's thumbnails; any name until thumbnails are registered. */
    export type Thumbnail = Register extends { config: { thumbnails: { thumbnails: infer T } } }
      ? 'original' | (keyof T & string)
      : Any;

    /** The app's emails by name, each a component and sample props for it; any until they are registered. */
    export type Emails = Register extends { config: { emails: infer E } }
      ? E
      : Record<string, import('./emails').EmailDefinition>;

    /** The app's `src/tiny/server.ts`, all its exports; any until it is registered. */
    export type Server = Register extends { server: infer S } ? S : Record<string, Any>;

    /** A user's role: the default ones (`visitor`, `admin`) and the app's. */
    export type Role = Register extends { config: { roles: { roles: readonly (infer R extends string)[] } } }
      ? R
      : import('@ampatspell/tiny-server').DefaultRole;

    /**
     * The events the server pushes, by type, each with its data: tiny's own and the app's (`src/tiny/config.ts`), or
     * any type besides tiny's until they are registered.
     */
    export type Events = import('./events/define').TinyEvents &
      (Register extends { config: { events: { types: infer E } } } ? NonNullable<E> : Record<string, unknown>);
  }
}
