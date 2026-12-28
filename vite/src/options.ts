import path from 'node:path';
import type { BundledTheme } from 'shiki/themes';
import type { TinyThemeKeys } from './theme-keys.js';

/**
 * A VS Code theme: the name of one of [Shiki's](https://shiki.style/themes), or the path of one of the app's own, a
 * `.json` file, from the app's root.
 */
export type TinyThemeName = BundledTheme | `${string}.json`;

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
  | 'navigation-background-color'
  | 'navigation-color'
  | 'navigation-hover-background-color'
  | 'navigation-active-background-color'
  | 'navigation-border-color'
  | 'navigation-focus-border-color';

/** A CSS color. */
export type TinyCssColor = `#${string}` | `${string}(${string})` | 'transparent' | 'white' | 'black';

/** One of Shiki's themes, and the colors that the admin shouldn't pick from it by itself. */
export type TinyBundledTheme<Name extends BundledTheme> = {
  /** The theme. */
  name: Name;
  /**
   * The admin's colors, each the name of one of the theme's, such as `button.background`, or a CSS color, such as
   * `#ffcc66`. The ones left out are picked as without it, to go with these.
   */
  colors?: Partial<Record<TinyThemeColor, TinyThemeKeys[Name] | TinyCssColor>>;
};

/** A theme of the app's own, and the colors that the admin shouldn't pick from it by itself. */
export type TinyOwnTheme = {
  /** Its path. */
  name: `${string}.json`;
  /** As for one of Shiki's, but with any name, as what the file has isn't known. */
  colors?: Partial<Record<TinyThemeColor, TinyThemeKeys[BundledTheme] | TinyCssColor | (string & {})>>;
};

/** A theme's name, or that and some of the admin's colors. */
export type TinyTheme = TinyThemeName | { [Name in BundledTheme]: TinyBundledTheme<Name> }[BundledTheme] | TinyOwnTheme;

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
   * for some. Passed to `createTiny()` through `virtual:tiny/logging`. In dev, SvelteKit logs requests itself, unless `http` is set, on or off.
   * @default false
   */
  logging?: boolean | { database?: boolean; files?: boolean; events?: boolean; http?: boolean };
  /**
   * Svelte DevTools in the Vite DevTools dock, with the Svelte Inspector (alt-x), in dev. Left out when the app sets
   * Vite's `devtools` option itself.
   * @default true
   */
  devtools?: boolean;
  /**
   * The VS Code themes that the admin takes its colors from, for light and for dark. With only one of them, the admin is
   * always that, and has no switch between the two. Without any, it has tiny's own colors, light and dark.
   *
   * With `{ name, colors }` instead of a theme's name, some of the colors are the app's to say, for that theme.
   */
  theme?: { light?: TinyTheme; dark?: TinyTheme };
};

/** A theme, and the colors that the app maps itself. */
export type ResolvedTheme = {
  name: TinyThemeName;
  colors?: Partial<Record<TinyThemeColor, string>>;
};

const resolveTheme = (theme: TinyTheme | undefined): ResolvedTheme | undefined => {
  return typeof theme === 'string' ? { name: theme } : theme;
};

export const resolveOptions = (options: TinyOptions) => {
  return {
    ...options,
    backend: options.backend ?? true,
    devtools: options.devtools ?? true,
    theme: { light: resolveTheme(options.theme?.light), dark: resolveTheme(options.theme?.dark) },
  };
};

export type ResolvedOptions = ReturnType<typeof resolveOptions>;

/** The app's routes directory, absolute. */
export const routesDir = (root: string, options: ResolvedOptions) => {
  return path.resolve(root, options.routes ?? 'src/routes');
};
