import path from 'node:path';
import type { BundledTheme } from 'shiki/themes';
import { defaultTheme } from './theme.js';

/** A color of the admin's: the name of its token, `--tiny-…`, without the `--tiny-`. */
export type TinyThemeColor =
  | 'background-color'
  | 'color'
  | 'faded-color'
  | 'accent-color'
  | 'on-accent-color'
  | 'faded-accent-color'
  | 'critical-color'
  | 'border-color'
  | 'faded-border-color'
  | 'focus-border-color'
  | 'selected-background-color'
  | 'today-background-color'
  | 'input-background-color'
  | 'button-background-color'
  | 'button-color'
  | 'checked-background-color'
  | 'checked-color'
  | 'card-background-color'
  | 'tooltip-background-color'
  | 'tooltip-color'
  | 'overlay-color'
  | 'backdrop-color'
  | 'navigation-background-color'
  | 'navigation-color'
  | 'navigation-hover-background-color'
  | 'navigation-active-background-color'
  | 'navigation-border-color'
  | 'navigation-focus-border-color';

/** Some of the admin's colors, each any CSS color, such as `#ffcc66` or `var(--tiny-accent-color)`. */
export type TinyThemeColors = Partial<Record<TinyThemeColor, string>>;

/** How the admin looks when it's light, or dark. */
export type TinyTheme = {
  /** Some of its colors. Those left out are tiny's own. */
  colors?: TinyThemeColors;
  /**
   * The theme of its highlighted code, one of [Shiki's](https://shiki.style/themes): `ayu-light`, or `one-dark-pro`, if
   * it's left out. The light one is also the default of markdown's on the app's own pages.
   */
  highlight?: BundledTheme;
};

/** How the admin looks, light and dark. */
export type TinyThemes = {
  /** When it's light: `defaultLight()` if it's left out. */
  light?: TinyTheme;
  /** When it's dark: `defaultDark()` if it's left out. */
  dark?: TinyTheme;
};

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
   * Log the server's operations to the console as they happen, in dev and in production: `true` for the database's
   * queries, the files' operations, the events sent to browsers and the requests, or `{ database, files, events, http }`
   * for some, and `false` for none. Passed to `createTiny()` through `virtual:tiny/logging`. In dev, SvelteKit logs
   * requests itself with `false`, or without `http` in the object.
   * @default true
   */
  logging?: boolean | { database?: boolean; files?: boolean; events?: boolean; http?: boolean };
  /**
   * Svelte DevTools in the Vite DevTools dock, with the Svelte Inspector (alt-x), in dev. Left out when the app sets
   * Vite's `devtools` option itself.
   * @default true
   */
  devtools?: boolean;
  /**
   * The admin's colors, and the themes of its highlighted code, for light and for dark.
   * @default defaultTheme()
   */
  theme?: TinyThemes;
};

export const resolveOptions = (options: TinyOptions) => {
  return {
    ...options,
    backend: options.backend ?? true,
    devtools: options.devtools ?? true,
    logging: options.logging ?? true,
    // One that's given has what it leaves out too
    theme: defaultTheme(options.theme),
  };
};

export type ResolvedOptions = ReturnType<typeof resolveOptions>;

/** The app's routes directory, absolute. */
export const routesDir = (root: string, options: TinyOptions) => {
  return path.resolve(root, options.routes ?? 'src/routes');
};
