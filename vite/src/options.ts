import path from 'node:path';

export interface TinyOptions {
  /**
   * Embed the admin. Nothing is written into the app; all of it happens through virtual files
   * and transforms:
   * - the admin's own `src/routes` tree is mirrored under `/_admin`;
   * - the app's root `+layout.svelte` is wrapped in the admin's `hello.svelte`, so every page
   *   (the admin's included) renders inside it. With no root layout, one is provided;
   * - with no `src/hooks.server.{ts,js}` of the app's own, one is provided that sets up the
   *   admin's server side. An app with its own hooks calls `createTiny()` from
   *   `@tiny/admin/server` itself.
   *
   * Pass `false` for none of it (e.g. the standalone admin).
   * @default true
   */
  admin?: boolean;
  /**
   * The app's routes directory (SvelteKit's `files.routes`).
   * @default 'src/routes'
   */
  routes?: string;
  /**
   * Log the server's operations to the console as they happen, for development: `true` for the database's queries
   * and the files' operations, or `{ database, files }` for some. Passed to `createTiny()` through
   * `virtual:tiny/server`.
   * @default false
   */
  logging?: boolean | { database?: boolean; files?: boolean };
}

export type ResolvedOptions = TinyOptions & { admin: boolean };

export function resolveOptions(options: TinyOptions): ResolvedOptions {
  return { ...options, admin: options.admin ?? true };
}

/** The app's routes directory, absolute. */
export function routesDir(root: string, options: TinyOptions) {
  return path.resolve(root, options.routes ?? 'src/routes');
}

/** The app's root `+layout.svelte`, whether or not it exists. */
export function rootLayout(root: string, options: TinyOptions) {
  return path.join(routesDir(root, options), '+layout.svelte');
}
