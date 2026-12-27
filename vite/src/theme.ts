/**
 * The admin's colors, from the VS Code themes in `tiny({ theme })`: a few of each theme's, as the tokens that
 * `_tokens.scss` in the backend gives, for it to derive the rest from. Read as the app builds, so that only the colors
 * reach the browser.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { blend, formatHex, formatHex8, parse, wcagContrast, type Color } from 'culori';
import jsonc from 'jsonc-parser';
import { bundledThemes, type BundledTheme } from 'shiki/themes';
import type { ResolvedOptions, TinyTheme } from './options.js';

export const SCHEMES = ['light', 'dark'] as const;

export type Scheme = (typeof SCHEMES)[number];

/** How much a color has to differ from what it's on, as WCAG asks of text, and of what isn't text, such as an icon. */
const TEXT_CONTRAST = 4.5;
const MARK_CONTRAST = 3;
/** Below this, two backgrounds beside each other look the same. */
const EDGE_CONTRAST = 1.1;

const WHITE = parse('#fff')!;
const BLACK = parse('#000')!;
const TRANSPARENT = parse('#0000')!;

/** tiny's own, as `_tokens.scss` has them, for a theme that has none that shows. */
const ACCENT = parse('#ff6660')!;
const CRITICAL = { light: parse('#d92d20')!, dark: parse('#ff7a70')! };

/** What `color` looks like over `background`, which is opaque: opaque too. */
const over = (color: Color, background: Color) => {
  return blend([background, color]);
};

/** The one that differs the most from `background`. */
const mostContrasting = (background: Color, colors: Color[]) => {
  return colors.reduce((most, color) => {
    return wcagContrast(color, background) > wcagContrast(most, background) ? color : most;
  });
};

/** The color as CSS has it: `#rrggbb`, or `#rrggbbaa` if it isn't opaque. */
const toHex = (color: Color) => {
  return (color.alpha ?? 1) < 1 ? formatHex8(color) : formatHex(color);
};

export const isFile = (theme: TinyTheme) => {
  return theme.endsWith('.json');
};

/** The absolute paths of the themes that are the app's own files. */
export const themeFiles = (options: ResolvedOptions, root: string) => {
  return Object.values(options.theme ?? {})
    .filter(isFile)
    .map((theme) => path.resolve(root, theme));
};

/** Which of light and dark the admin has: those with a theme, or both without any. */
export const themeSchemes = (options: ResolvedOptions) => {
  const schemes = SCHEMES.filter((scheme) => options.theme?.[scheme]);
  return schemes.length ? schemes : [...SCHEMES];
};

/** The theme for `scheme`, if it's one of the app's own files: Shiki's are loaded by name. */
export const ownTheme = async (options: ResolvedOptions, root: string, scheme: Scheme) => {
  const theme = options.theme?.[scheme];
  return theme && isFile(theme) ? await readFile(path.resolve(root, theme)) : undefined;
};

const readFile = async (file: string): Promise<unknown> => {
  const errors: jsonc.ParseError[] = [];
  const theme = jsonc.parse(await fs.readFile(file, 'utf8'), errors, { allowTrailingComma: true });
  const [error] = errors;
  if (error) {
    throw new Error(
      `[tiny] The theme ${file} isn't JSON: ${jsonc.printParseErrorCode(error.error)} at ${error.offset}`,
    );
  }
  return theme;
};

const readBundled = async (name: string): Promise<unknown> => {
  if (!Object.hasOwn(bundledThemes, name)) {
    throw new Error(`[tiny] Shiki has no theme named "${name}". One of the app's own is a path to a .json file`);
  }
  return (await bundledThemes[name as BundledTheme]()).default;
};

/** The theme's `colors`, by VS Code's key, as a function that gives the first of `keys` it has. */
const readColors = async (theme: TinyTheme, root: string) => {
  const read = await (isFile(theme) ? readFile(path.resolve(root, theme)) : readBundled(theme));
  const colors = (read as { colors?: Record<string, unknown> } | undefined)?.colors ?? {};
  return (...keys: string[]) => {
    return keys.map((key) => parse(String(colors[key]))).filter((color) => color !== undefined);
  };
};

/** The tokens' colors, from a theme for light or dark. */
const toTokens = async (theme: TinyTheme, scheme: Scheme, root: string) => {
  const colors = await readColors(theme, root);

  const [page] = colors('editor.background');
  const [foreground] = colors('editor.foreground', 'foreground');
  if (!page || !foreground) {
    throw new Error(`[tiny] The theme ${theme} has no editor.background or editor.foreground in its colors`);
  }
  const background = over(page, scheme === 'light' ? WHITE : BLACK);
  const color = over(foreground, background);

  // The first that shows on the page
  const pick = (keys: string[], fallback: Color) => {
    const found = colors(...keys).map((color) => over(color, background));
    return found.find((color) => wcagContrast(color, background) >= MARK_CONTRAST) ?? fallback;
  };
  const accent = pick(
    ['textLink.foreground', 'button.background', 'focusBorder', 'badge.background', 'terminal.ansiBlue'],
    ACCENT,
  );
  const critical = pick(['errorForeground', 'editorError.foreground', 'terminal.ansiRed'], CRITICAL[scheme]);

  const bar = over(colors('activityBar.background', 'sideBar.background')[0] ?? background, background);
  const labels = [...colors('activityBar.foreground', 'sideBarTitle.foreground'), color].map((color) =>
    over(color, bar),
  );
  const label =
    labels.find((color) => wcagContrast(color, bar) >= TEXT_CONTRAST) ??
    mostContrasting(bar, [...labels, WHITE, BLACK]);
  const mixed = (alpha: number) => over({ ...label, alpha }, bar);

  return {
    '--tiny-background-color': background,
    '--tiny-color': color,
    '--tiny-accent-color': accent,
    '--tiny-on-accent-color': mostContrasting(accent, [WHITE, BLACK]),
    '--tiny-critical-color': critical,
    '--tiny-navigation-background-color': bar,
    '--tiny-navigation-color': label,
    '--tiny-navigation-hover-background-color': mixed(0.08),
    '--tiny-navigation-active-background-color': mixed(0.16),
    // In many themes the navigation's background is the page's: a line between them, as between a list and its item
    '--tiny-navigation-border-color': wcagContrast(bar, background) < EDGE_CONTRAST ? mixed(0.125) : TRANSPARENT,
  };
};

/** The CSS that gives the tokens the themes' colors, or none without a theme. */
export const themeCss = async (options: ResolvedOptions, root: string) => {
  const themes = await Promise.all(
    SCHEMES.flatMap((scheme) => {
      const theme = options.theme?.[scheme];
      return theme ? [toTokens(theme, scheme, root)] : [];
    }),
  );
  const [first] = themes;
  if (!first) {
    return '';
  }
  const names = Object.keys(first) as (keyof typeof first)[];
  const lines = names.map((name) => {
    const values = themes.map((tokens) => toHex(tokens[name]));
    // With one theme, the admin's `color-scheme` is only that
    const value = values.length > 1 ? `light-dark(${values.join(', ')})` : values[0];
    return `  ${name}: ${value};`;
  });
  // The class twice, to win over tiny's own tokens, in `tiny.scss`, wherever the bundler puts the two
  return ['.tiny-backend.tiny-backend {', ...lines, '}'].join('\n');
};
