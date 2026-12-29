import path from 'node:path';
import { assertTimeZone } from './asserts.js';

/** What the Vite plugin takes. */
export type TinyOptions = {
  /**
   * Embed the backend. Nothing is written into the app; all of it happens through virtual files
   * and transforms:
   * - the backend's own `src/routes/_admin` and `src/routes/_public` trees are mirrored at `/_admin` and `/_public`;
   * - the app's root `+layout.svelte` is wrapped in the backend's `hello.svelte`, so every page
   *   (the backend's included) renders inside it. With no root layout, one is provided;
   * - with no root `+error.svelte`, one is provided that renders the backend's `error.svelte`;
   * - with no `src/hooks.server.{ts,js}` of the app's own, one is provided that sets up the
   *   backend's server side. An app with its own hooks calls `createTiny()` from
   *   `@ampatspell/tiny/server` itself.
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
   * Log the server's operations to the console as they happen, in dev and in production: the database's queries, the
   * files' operations, the events sent to browsers and the requests. `false` for none, or an object to leave some out,
   * `{ database: false }`, and to set the `timezone` of the time each message starts with, such as `Europe/Riga`:
   * without it, or `TINY_LOG_TIME_ZONE` where the app runs, which wins over it, that's the local time. Passed to
   * `createTiny()` through `virtual:tiny/logging`. In dev, SvelteKit logs requests itself with `false`.
   * @default true
   */
  logging?: boolean | { database?: boolean; files?: boolean; events?: boolean; http?: boolean; timezone?: string };
  /**
   * Svelte DevTools in the Vite DevTools dock, with the Svelte Inspector (alt-x), in dev. Left out when the app sets
   * Vite's `devtools` option itself.
   * @default true
   */
  devtools?: boolean;
};

export const resolveOptions = (options: TinyOptions) => {
  if (typeof options.logging === 'object') {
    assertTimeZone(options.logging.timezone);
  }
  return {
    ...options,
    backend: options.backend ?? true,
    devtools: options.devtools ?? true,
    logging: options.logging ?? true,
  };
};

export type ResolvedOptions = ReturnType<typeof resolveOptions>;

/** The app's routes directory, absolute. */
export const routesDir = (root: string, options: TinyOptions) => {
  return path.resolve(root, options.routes ?? 'src/routes');
};
