// Ambient types for the virtual modules provided by `@ampatspell/tiny-vite`.
// Reference from an app's `src/app.d.ts`:
//   /// <reference types="@ampatspell/tiny/vite/client" />

declare module 'virtual:tiny/backend' {
  /** `true` when the backend is mounted inside a host app, `false` when it runs standalone. */
  export const embedded: boolean;
}

declare module 'virtual:tiny/thumbnails' {
  // `@ampatspell/tiny-server`'s `FileThumbnail`, without depending on sharp here
  /* eslint-disable @typescript-eslint/no-explicit-any */
  interface Thumbnail {
    process(image: any): any;
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /**
   * The app's thumbnails: `types` of `<dir>/thumbnails.ts`'s default export (`defineThumbnails()` from
   * `@ampatspell/tiny/thumbnails`), keyed by variant name, or none.
   */
  export const thumbnails: Record<string, Thumbnail>;

  /**
   * The variant a file's `url` is of: `preview` of `<dir>/thumbnails.ts`'s default export (`defineThumbnails()` from
   * `@ampatspell/tiny/thumbnails`), or `original`.
   */
  export const preview: string;
}

declare module 'virtual:tiny/roles' {
  /**
   * All roles a user can have: `roles` of `<dir>/roles.ts`'s default export (`defineRoles()` from
   * `@ampatspell/tiny/roles`), the default ones included, or `undefined` for only the default ones.
   */
  export const roles: readonly string[] | undefined;
  /** The roles that may upload files, besides `admin`: `uploads` of the same export, or `undefined` for each but `visitor`. */
  export const uploads: readonly string[] | undefined;
  /** Whether anyone may sign up: `signUp` of the same export, or `undefined` if it doesn't say, for yes. */
  export const signUp: boolean | undefined;
}

declare module 'virtual:tiny/events' {
  /**
   * The app's events: `<dir>/events.ts`'s default export (`defineEvents()` from `@ampatspell/tiny/events/define`), or
   * `undefined` without one.
   */
  export const events: { anonymous: boolean } | undefined;
}

declare module 'virtual:tiny/resources' {
  /**
   * The backend's resources: the default export of `<dir>/resources.ts` (`defineResources()` from
   * `@ampatspell/tiny/resources/define`), or none. Typed by the backend. A module of its own: the app's resources
   * extend the backend's modules, so those can't import it without a cycle.
   */
  export const resources: unknown[];
}

declare module 'virtual:tiny/validate' {
  /**
   * Who may see which pages: the default export of `<dir>/validate.ts` (`defineValidate()` from
   * `@ampatspell/tiny/validate`), or `undefined` for the backend's default. Typed by the backend. A module of its own: the
   * app's `validate.ts` imports the backend's, so that can't import it without a cycle.
   */
  export const validate: unknown;
}

declare module 'virtual:tiny/migrations' {
  // Kysely's `Migration`, without depending on kysely here
  /* eslint-disable @typescript-eslint/no-explicit-any */
  interface Migration {
    up(db: any): Promise<void>;
    down?(db: any): Promise<void>;
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /** The app's migrations from `<dir>/migrations/*.ts`, keyed by file name without extension. */
  export const migrations: Record<string, Migration>;
}

declare module 'virtual:tiny/emails' {
  /** The app's emails, by name: the default export of `<dir>/emails.ts` (`defineEmails()`), or none. Typed by the backend. */
  export const emails: Record<string, unknown>;
}

declare module 'virtual:tiny/markdown' {
  /**
   * The components markdown can use, by name: the default export of `<dir>/markdown.ts` (`defineMarkdown()` from
   * `@ampatspell/tiny/markdown/define`), or none. Typed by the backend.
   */
  export const components: Record<string, unknown>;
  /**
   * How markdown highlights fenced code: the default export's `highlight`, with its theme, `false` for none, or
   * `undefined` for tiny's theme. Typed by the backend.
   */
  export const highlight: unknown;
  /** The component markdown renders in: the default export's `theme`, or `undefined`. Typed by the backend. */
  export const theme: unknown;
  /** The other variants of markdown, by name, each with its own of these, or none. Typed by the backend. */
  export const variants: Record<string, unknown>;
}

declare module 'virtual:tiny/dashboard' {
  /**
   * The admin's dashboard: the component `<dir>/dashboard.svelte` exports, or `undefined` for the backend's placeholder.
   * Typed by the backend.
   */
  export const dashboard: unknown;
}

declare module 'virtual:tiny/server' {
  /** The app's `<dir>/server.ts`, all its exports, or none. For the server only. Typed by the backend. */
  export const server: Record<string, unknown>;
}

declare module 'virtual:tiny/errors' {
  /**
   * The app's `<dir>/errors.ts`, all its exports, or none: on the server and in the browser both. Typed by the
   * backend.
   */
  export const errors: Record<string, unknown>;
}

declare module 'virtual:tiny/logging' {
  /** What the server logs as it happens: `tiny({ logging })`. */
  export const logging: boolean | { database?: boolean; files?: boolean; events?: boolean; http?: boolean };
}
