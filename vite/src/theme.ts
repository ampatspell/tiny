import type { TinyTheme, TinyThemeColor, TinyThemes } from './options.js';

// The colors in the backend's `_tokens.scss`, light and dark apart: a change to one is a change to both. Those that
// follow from others do here too, so that changing one of these changes them as well

/** What light and dark have the same. */
const both = {
  'faded-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'accent-color': '#ff6660',
  'on-accent-color': '#fff',
  'faded-accent-color': 'color-mix(in srgb, var(--tiny-accent-color) 30%, var(--tiny-background-color))',
  'border-color': 'color-mix(in srgb, var(--tiny-tint-color) 12.5%, transparent)',
  'faded-border-color': 'color-mix(in srgb, var(--tiny-tint-color) 7.5%, transparent)',
  'focus-border-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'selected-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, transparent)',
  'today-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 10%, transparent)',
  'checked-color': 'var(--tiny-button-color)',
  'card-background-color': 'var(--tiny-background-color)',
  'overlay-color': 'color-mix(in srgb, var(--tiny-background-color) 70%, transparent)',
  'navigation-color': '#fff',
  'navigation-hover-background-color': '#222',
  'navigation-border-color': 'transparent',
  'navigation-focus-border-color': 'color-mix(in srgb, var(--tiny-navigation-color) 50%, transparent)',
};

/** Tiny's own colors when the admin is light, all of them, for `tiny({ theme })`: as they are, or to change some. */
export const defaultLightColors: Record<TinyThemeColor, string> = {
  ...both,
  'background-color': '#fff',
  'color': '#333',
  'critical-color': '#d92d20',
  'input-background-color': 'var(--tiny-background-color)',
  'button-background-color': 'var(--tiny-color)',
  'button-color': 'var(--tiny-background-color)',
  'checked-background-color': 'var(--tiny-color)',
  'tooltip-background-color': 'var(--tiny-color)',
  'tooltip-color': 'var(--tiny-background-color)',
  'backdrop-color': 'rgb(0 0 0 / 0.4)',
  'navigation-background-color': '#333',
  'navigation-active-background-color': '#111',
};

/** Tiny's own colors when the admin is dark, all of them, for `tiny({ theme })`: as they are, or to change some. */
export const defaultDarkColors: Record<TinyThemeColor, string> = {
  ...both,
  'background-color': '#1e1e1e',
  'color': '#ddd',
  'critical-color': '#ff7a70',
  'input-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, var(--tiny-background-color))',
  'button-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'button-color': 'var(--tiny-color)',
  'checked-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 28%, var(--tiny-background-color))',
  'tooltip-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'tooltip-color': 'var(--tiny-color)',
  'backdrop-color': 'rgb(0 0 0 / 0.6)',
  'navigation-background-color': '#141414',
  'navigation-active-background-color': '#303030',
};

/** Tiny's own theme when the admin is light, with what `theme` changes in it. */
export const defaultLight = ({ highlight = 'ayu-light', colors }: TinyTheme = {}): Required<TinyTheme> => {
  return { highlight, colors: { ...defaultLightColors, ...colors } };
};

/** Tiny's own theme when the admin is dark, with what `theme` changes in it. */
export const defaultDark = ({ highlight = 'ayu-mirage', colors }: TinyTheme = {}): Required<TinyTheme> => {
  return { highlight, colors: { ...defaultDarkColors, ...colors } };
};

/** Tiny's own theme, light and dark, with what it's given changed: the admin's without `tiny({ theme })`. */
export const defaultTheme = ({ light, dark }: TinyThemes = {}): Record<keyof TinyThemes, Required<TinyTheme>> => {
  return { light: defaultLight(light), dark: defaultDark(dark) };
};
