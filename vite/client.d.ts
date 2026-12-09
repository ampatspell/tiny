// Ambient types for the virtual modules provided by `@tiny/vite`.
// Reference from an app's `src/app.d.ts`:
//   /// <reference types="@tiny/vite/client" />

declare module 'virtual:tiny/client' {
  /** Where the admin is mounted: `''` when standalone, e.g. `'/_admin'` when embedded. */
  export const adminBase: string;

  /** `true` when the admin is mounted inside a host app, `false` when it runs standalone. */
  export const embedded: boolean;

  /**
   * The admin's resources: the default export of `<dir>/resources.ts` (`defineResources()` from
   * `@tiny/admin/resources/define`), or none. Typed by the admin.
   */
  export const resources: unknown[];

  /**
   * The variant a file's `url` is of: `preview` of `<dir>/thumbnails.ts`'s default export (`defineThumbnails()` from
   * `@tiny/admin/thumbnails`), or `original`.
   */
  export const preview: string;
}

declare module 'virtual:tiny/server' {
  // Kysely's `Migration`, without depending on kysely here
  /* eslint-disable @typescript-eslint/no-explicit-any */
  interface Migration {
    up(db: any): Promise<void>;
    down?(db: any): Promise<void>;
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /** The app's migrations from `<dir>/migrations/*.ts`, keyed by file name without extension. */
  export const migrations: Record<string, Migration>;

  // `@tiny/server`'s `FileThumbnail`, without depending on sharp here
  /* eslint-disable @typescript-eslint/no-explicit-any */
  interface Thumbnail {
    process(image: any): any;
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /**
   * The app's thumbnails: `thumbnails` of `<dir>/thumbnails.ts`'s default export (`defineThumbnails()` from
   * `@tiny/admin/thumbnails`), keyed by variant name, or none.
   */
  export const thumbnails: Record<string, Thumbnail>;

  /** What the server logs as it happens: `tiny({ logging })`. */
  export const logging: boolean | { database?: boolean; files?: boolean };
}
