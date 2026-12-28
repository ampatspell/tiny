import type { TinyTheme, TinyThemeColor, TinyThemes } from './options.js';

// The colors in the backend's `_tokens.scss`, light and dark apart: a change to one is a change to both. Those that
// follow from others do here too, so that changing one of these changes them as well

/** What light and dark have the same. */
const both = {
  'accent-color': '#ff6660',
  'faded-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'faded-accent-color': 'color-mix(in srgb, var(--tiny-accent-color) 30%, var(--tiny-background-color))',
  'border-color': 'color-mix(in srgb, var(--tiny-tint-color) 12.5%, transparent)',
  'faded-border-color': 'color-mix(in srgb, var(--tiny-tint-color) 7.5%, transparent)',
  'focus-border-color': 'color-mix(in srgb, var(--tiny-color) 62%, transparent)',
  'selected-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, transparent)',
  'today-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 10%, transparent)',
  'checked-color': 'var(--tiny-button-color)',
  'overlay-color': 'color-mix(in srgb, var(--tiny-background-color) 70%, transparent)',
  'navigation-focus-border-color': 'color-mix(in srgb, var(--tiny-navigation-color) 50%, transparent)',
};

/**
 * Tiny's own colors when the admin is light, all of them, for `tiny({ theme })`: as they are, or to change some. They
 * are of Tomorrow, except the accent: https://github.com/chriskempson/tomorrow-theme
 */
export const defaultLightColors: Record<TinyThemeColor, string> = {
  ...both,
  'background-color': '#fff',
  'color': '#4d4d4c',
  'on-accent-color': '#fff',
  'critical-color': '#c82829',
  'input-background-color': 'var(--tiny-background-color)',
  'button-background-color': 'var(--tiny-color)',
  'button-color': 'var(--tiny-background-color)',
  'checked-background-color': 'var(--tiny-color)',
  'tooltip-background-color': 'var(--tiny-color)',
  'tooltip-color': 'var(--tiny-background-color)',
  'card-background-color': 'var(--tiny-background-color)',
  'backdrop-color': 'rgb(0 0 0 / 0.4)',
  'navigation-background-color': '#efefef',
  'navigation-color': '#4d4d4c',
  'navigation-hover-background-color': '#e3e3e3',
  'navigation-active-background-color': '#d6d6d6',
  'navigation-border-color': '#d6d6d6',
};

/**
 * Tiny's own colors when the admin is dark, all of them, for `tiny({ theme })`: as they are, or to change some. They
 * are of One Monokai, a theme of VS Code's, except the accent: https://github.com/azemoh/vscode-one-monokai
 */
export const defaultDarkColors: Record<TinyThemeColor, string> = {
  ...both,
  'background-color': '#282c34',
  'color': '#d7dae0',
  'on-accent-color': '#f8fafd',
  'critical-color': '#e06c75',
  'input-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 5%, var(--tiny-background-color))',
  'button-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'button-color': 'var(--tiny-color)',
  'checked-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 28%, var(--tiny-background-color))',
  'tooltip-background-color': 'color-mix(in srgb, var(--tiny-tint-color) 16%, var(--tiny-background-color))',
  'tooltip-color': 'var(--tiny-color)',
  'card-background-color': '#21252b',
  'backdrop-color': 'rgb(0 0 0 / 0.6)',
  'navigation-background-color': '#21252b',
  'navigation-color': '#d7dae0',
  'navigation-hover-background-color': '#2c313a',
  'navigation-active-background-color': '#383e4a',
  'navigation-border-color': '#181a1f',
};

/** Tiny's own theme when the admin is light, with what `theme` changes in it. */
export const defaultLight = ({ highlight = 'one-light', colors }: TinyTheme = {}): Required<TinyTheme> => {
  return { highlight, colors: { ...defaultLightColors, ...colors } };
};

/** Tiny's own theme when the admin is dark, with what `theme` changes in it. */
export const defaultDark = ({ highlight = 'nord', colors }: TinyTheme = {}): Required<TinyTheme> => {
  return { highlight, colors: { ...defaultDarkColors, ...colors } };
};

/** Tiny's own theme, light and dark, with what it's given changed: the admin's without `tiny({ theme })`. */
export const defaultTheme = ({ light, dark }: TinyThemes = {}): Record<keyof TinyThemes, Required<TinyTheme>> => {
  return { light: defaultLight(light), dark: defaultDark(dark) };
};
