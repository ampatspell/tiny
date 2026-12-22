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
     *     // `Thumbnail`: `original` and these thumbnails' names
     *     thumbnails: typeof import('./thumbnails').default;
     *     // `Role`: the default roles and these
     *     roles: typeof import('./roles').default;
     *     // `Emails`: these emails, with their props
     *     emails: typeof import('./emails').default;
     *     // `Server`: this module's exports
     *     server: typeof import('./server');
     *     // `Events`: tiny's events and these
     *     events: typeof import('./events').default;
     *     // `MarkdownHighlight`: `default`, `backend` and these themes' names
     *     markdown: typeof import('./markdown').default;
     *   }
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    export interface Register {}

    /** A file's variant: `original` or one of the app's thumbnails; any name until thumbnails are registered. */
    export type Thumbnail = Register extends { thumbnails: { types: infer T } } ? 'original' | (keyof T & string) : Any;

    /**
     * The name of a theme markdown highlights code with: `default`, `backend` (the admin's) and those of the app's
     * `highlight.themes` (`defineMarkdown()`); any name until markdown is registered.
     */
    export type MarkdownHighlight = Register extends { markdown: { highlight?: infer H } }
      ? 'default' | 'backend' | (H extends { themes?: infer T } ? keyof NonNullable<T> & string : never)
      : string;

    /** The app's emails by name, each a component and sample props for it; any until they are registered. */
    export type Emails = Register extends { emails: infer E } ? E : Record<string, import('./emails').EmailDefinition>;

    /** The app's `src/tiny/server.ts`, all its exports; any until it is registered. */
    export type Server = Register extends { server: infer S } ? S : Record<string, Any>;

    /** A user's role: the default ones (`visitor`, `admin`) and the app's. */
    export type Role = Register extends { roles: { roles: readonly (infer R extends string)[] } }
      ? R
      : import('@ampatspell/tiny-server').DefaultRole;

    /**
     * The events the server pushes, by type, each with its data: tiny's own and the app's (`src/tiny/events.ts`), or
     * any type besides tiny's until they are registered.
     */
    export type Events = import('./events/define').TinyEvents &
      (Register extends { events: { types: infer E } } ? NonNullable<E> : Record<string, unknown>);
  }
}
