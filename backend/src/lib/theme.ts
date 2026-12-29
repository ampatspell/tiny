import type { BundledTheme } from 'shiki/themes';
import type { Fonts } from './fonts.svelte';

/** One of tiny's colors: the name of its token, `--tiny-…`, without the `--tiny-`. */
export type ThemeColor =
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

/** Some of tiny's colors, each any CSS color, such as `#ffcc66` or `var(--tiny-accent-color)`. */
export type ThemeColors = Partial<Record<ThemeColor, string>>;

/** How tiny looks when it's light, or dark. */
export type Theme = {
  /** Some of its colors. Those left out are tiny's own. */
  colors?: ThemeColors;
  /**
   * The theme of its highlighted code, one of [Shiki's](https://shiki.style/themes): `ayu-light`, or `nord`, if
   * it's left out. In the admin, and the default of markdown on the app's own pages.
   */
  highlight?: BundledTheme;
};

/** Tiny's font and text sizes, each named after its token, `--tiny-…`, without the `--tiny-`; and what loads the font. */
export type ThemeFont = {
  /**
   * What's loaded from Google Fonts, on every page: Ubuntu Mono, if it's left out. `false` for nothing, such as for a font
   * the app has itself.
   */
  'load'?: Fonts | false;
  /** The font, as CSS has it: `'Ubuntu Mono', monospace`, if it's left out. Another has to be in `load`. */
  'font-family'?: string;
  /** The size of most text: `15px`, if it's left out. */
  'font-size'?: string;
  /** A little smaller than `font-size`: `14px`, if it's left out. */
  'font-size-medium'?: string;
  /** The smallest: `13px`, if it's left out. */
  'font-size-small'?: string;
  /** The weight of text that isn't bold: `400`, if it's left out. */
  'font-weight'?: string;
};

/** Light or dark: the one that shows, never `system`. */
export type ColorSchemeName = 'light' | 'dark';

/** How tiny looks: its colors, light and dark, and its font. One of `light` and `dark` can be `null`, not both. */
export type Themes = {
  /** When it's light: `defaultLight()` if it's left out. `null` for none: it's always dark, and has no switch. */
  light?: Theme | null;
  /** When it's dark: `defaultDark()` if it's left out. `null` for none: it's always light, and has no switch. */
  dark?: Theme | null;
  /** Its font and text sizes, light and dark both: `defaultFont` for what's left out. */
  font?: ThemeFont;
  /**
   * What `useColorScheme()` has as `current` on the server when the system's is picked, as only the browser knows which
   * that is: `light`, if it's left out. Colors don't need it.
   */
  fallback?: ColorSchemeName;
} & ({ light?: Theme } | { dark?: Theme });

// Tiny's own colors, light and dark apart. Most follow from a few others, so that changing one changes them as well. The
// CLI's `templates/theme` has some of these, the themes of code and the font: a change to one is a change to both

/** What light and dark have the same. */
const both = {
  'accent-color': '#ff6660',
  'faded-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'faded-accent-color': 'color-mix(in srgb, var(--tiny-accent-color) 30%, var(--tiny-background-color))',
  'border-color': 'color-mix(in srgb, var(--tiny-tint-color) 12.5%, transparent)',
  'faded-border-color': 'color-mix(in srgb, var(--tiny-tint-color) 7.5%, transparent)',
  'focus-border-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'selected-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, transparent)',
  // A calendar's today
  'today-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 10%, transparent)',
  'checked-color': 'var(--tiny-button-color)',
  // Over a file, behind what shows on hover
  'overlay-color': 'color-mix(in srgb, var(--tiny-background-color) 70%, transparent)',
  'navigation-focus-border-color': 'color-mix(in srgb, var(--tiny-navigation-color) 50%, transparent)',
};

/**
 * Tiny's own colors when the admin is light, all of them, for `defineTheme()`: as they are, or to change some. They
 * are of Ayu Light, except the accent, and the page, which is white: https://github.com/ayu-theme/vscode-ayu
 */
export const defaultLightColors: Record<ThemeColor, string> = {
  ...both,
  'background-color': '#fff',
  // Ayu's, a bit darker, and not see-through as it is there: a button is filled with it too
  'color': '#373A3F',
  // The text's on what's filled with the accent
  'on-accent-color': '#fff',
  'critical-color': '#e65050',
  'input-background-color': 'var(--tiny-background-color)',
  // A regular button's: filled with the text's color. In the dark that's a pale block, so not there
  'button-background-color': 'var(--tiny-color)',
  'button-color': 'var(--tiny-background-color)',
  'checked-background-color': 'var(--tiny-color)',
  'tooltip-background-color': 'var(--tiny-color)',
  'tooltip-color': 'var(--tiny-background-color)',
  'card-background-color': 'var(--tiny-background-color)',
  'backdrop-color': 'rgb(0 0 0 / 0.4)',
  'navigation-background-color': '#f8f9fa',
  'navigation-color': '#4e5359',
  'navigation-hover-background-color': '#eef0f2',
  'navigation-active-background-color': '#e4e7eb',
  'navigation-border-color': '#e7eaed',
};

/**
 * Tiny's own colors when the admin is dark, all of them, for `defineTheme()`: as they are, or to change some. They
 * are of One Monokai, a theme of VS Code's, except the accent: https://github.com/azemoh/vscode-one-monokai
 */
export const defaultDarkColors: Record<ThemeColor, string> = {
  ...both,
  'background-color': '#282c34',
  'color': '#d7dae0',
  'on-accent-color': '#f8fafd',
  'critical-color': '#e06c75',
  // An input's, and of what looks like one, such as a dropdown or a file: a little lighter than the page
  'input-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, var(--tiny-background-color))',
  'button-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'button-color': 'var(--tiny-color)',
  // A checked checkbox's, and a calendar's selected day's: as a button's, but further from today's
  'checked-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 28%, var(--tiny-background-color))',
  'tooltip-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'tooltip-color': 'var(--tiny-color)',
  // A popup's, such as a dropdown's or a dialog's: a little darker than the page
  'card-background-color': '#21252b',
  'backdrop-color': 'rgb(0 0 0 / 0.6)',
  'navigation-background-color': '#21252b',
  'navigation-color': '#d7dae0',
  'navigation-hover-background-color': '#2c313a',
  'navigation-active-background-color': '#383e4a',
  'navigation-border-color': '#181a1f',
};

/** Tiny's own font, what loads it, and text sizes, all of them. */
export const defaultFont: Required<ThemeFont> = {
  'load': { families: { 'Ubuntu Mono': { wght: [400, 700] } }, display: 'swap' },
  'font-family': "'Ubuntu Mono', monospace",
  'font-size': '15px',
  'font-size-medium': '14px',
  'font-size-small': '13px',
  'font-weight': '400',
};

/** Tiny's own theme when the admin is light, with what `theme` changes in it. */
export const defaultLight = ({ highlight = 'ayu-light', colors }: Theme = {}): Required<Theme> => {
  return { highlight, colors: { ...defaultLightColors, ...colors } };
};

/** Tiny's own theme when the admin is dark, with what `theme` changes in it. */
export const defaultDark = ({ highlight = 'nord', colors }: Theme = {}): Required<Theme> => {
  return { highlight, colors: { ...defaultDarkColors, ...colors } };
};

/** A theme with nothing left out, as `defaultTheme()` returns it. */
export type FullThemes = {
  /** When it's light: `null` if it's always dark. */
  light: Required<Theme> | null;
  /** When it's dark: `null` if it's always light. */
  dark: Required<Theme> | null;
  /** Its font and text sizes. */
  font: Required<ThemeFont>;
  /** What `useColorScheme()` has as `current` on the server when the system's is picked. */
  fallback: ColorSchemeName;
};

/** Tiny's own theme, light and dark, with what it's given changed: what an app has without `src/tiny/theme.ts`. */
export const defaultTheme = ({ light, dark, font, fallback = 'light' }: Themes = {}): FullThemes => {
  if (light === null && dark === null) {
    throw new Error("A theme has to be light, dark or both: `light` and `dark` can't both be `null`");
  }
  return {
    light: light === null ? null : defaultLight(light),
    dark: dark === null ? null : defaultDark(dark),
    font: { ...defaultFont, ...font },
    fallback,
  };
};

/**
 * How tiny looks: its colors, light and dark, and its font, in the admin and as `var(--tiny-…)` on the app's own pages;
 * and the themes of highlighted code. The default export of `src/tiny/theme.ts`, which an app has only to
 * change them:
 *
 *   export default defineTheme(() => ({
 *     light: { colors: { 'accent-color': '#f29718' } },
 *     dark: { colors: { 'background-color': '#242936' }, highlight: 'github-dark' },
 *     font: { 'font-size': '16px' },
 *   }));
 *
 * What's left out is tiny's own, as is all of it without the file. `dark: null` is for no dark one: tiny is always light
 * then, and the dashboard has no switch. So is `light: null`, for always dark.
 */
export const defineTheme = (cb: () => Themes) => {
  return cb();
};
