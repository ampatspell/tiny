import path from 'node:path';
import { BACKEND_ROUTE } from './constants.js';

export interface TinyOptions {
  /**
   * Embed the backend. Nothing is written into the app; all of it happens through virtual files
   * and transforms:
   * - the backend's own `src/routes` tree is mirrored under `/_admin`;
   * - the app's root `+layout.svelte` is wrapped in the backend's `hello.svelte`, so every page
   *   (the backend's included) renders inside it. With no root layout, one is provided;
   * - with no root `+error.svelte`, one is provided that renders the backend's `error.svelte`;
   * - with no `src/hooks.server.{ts,js}` of the app's own, one is provided that sets up the
   *   backend's server side. An app with its own hooks calls `createTiny()` from
   *   `@tiny/backend/server` itself.
   *
   * Pass `false` for none of it (e.g. the standalone backend).
   * @default true
   */
  backend?: boolean;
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
  /**
   * Svelte DevTools in the Vite DevTools dock, with the Svelte Inspector (alt-x), in dev. Left out when the app sets
   * Vite's `devtools` option itself.
   * @default true
   */
  devtools?: boolean;
}

export type ResolvedOptions = TinyOptions & { backend: boolean; devtools: boolean };

export function resolveOptions(options: TinyOptions): ResolvedOptions {
  return { ...options, backend: options.backend ?? true, devtools: options.devtools ?? true };
}

/** The app's routes directory, absolute. */
export function routesDir(root: string, options: TinyOptions) {
  return path.resolve(root, options.routes ?? 'src/routes');
}

/** Where the backend is mounted: `''` when standalone. */
export function backendBase(options: ResolvedOptions) {
  return options.backend ? BACKEND_ROUTE : '';
}
