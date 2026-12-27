/**
 * The admin's colors, from the VS Code themes in `tiny({ theme })`: a few of each theme's, as the tokens that
 * `_tokens.scss` in the backend gives, for it to derive the rest from. Read as the app builds, so that only the colors
 * reach the browser.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { blend, converter, formatHex, formatHex8, parse, wcagContrast, type Color } from 'culori';
import jsonc from 'jsonc-parser';
import { bundledThemes, type BundledTheme } from 'shiki/themes';
import type { ResolvedOptions, ResolvedTheme, TinyThemeColor, TinyThemeName } from './options.js';

export const SCHEMES = ['light', 'dark'] as const;

export type Scheme = (typeof SCHEMES)[number];

/** How much a color has to differ from what it's on, as WCAG asks of text, and of what isn't text, such as an icon. */
const TEXT_CONTRAST = 4.5;
const MARK_CONTRAST = 3;
/** Enough for a fill, such as a checked checkbox's, whose mark is what has to be read. */
const FILL_CONTRAST = 2;
/** Below this, two backgrounds beside each other look the same. */
const EDGE_CONTRAST = 1.1;
/** A hint of a difference, as an input's background has from the page's. */
const HINT_CONTRAST = 1.04;
/** The most an input's has. */
const INPUT_MAX_CONTRAST = 1.3;
/** The least a button's background has, from what it's on. */
const BUTTON_CONTRAST = 1.2;

const WHITE = parse('#fff')!;
const BLACK = parse('#000')!;
const TRANSPARENT = parse('#0000')!;

const toOklch = converter('oklch');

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

export const isFile = (name: TinyThemeName) => {
  return name.endsWith('.json');
};

/** The absolute paths of the themes that are the app's own files. */
export const themeFiles = (options: ResolvedOptions, root: string) => {
  return SCHEMES.flatMap((scheme) => options.theme[scheme]?.name ?? [])
    .filter(isFile)
    .map((name) => path.resolve(root, name));
};

/** Which of light and dark the admin has: those with a theme, or both without any. */
export const themeSchemes = (options: ResolvedOptions) => {
  const schemes = SCHEMES.filter((scheme) => options.theme[scheme]);
  return schemes.length ? schemes : [...SCHEMES];
};

/** The theme for `scheme`, if it's one of the app's own files: Shiki's are loaded by name. */
export const ownTheme = async (options: ResolvedOptions, root: string, scheme: Scheme) => {
  const name = options.theme[scheme]?.name;
  return name && isFile(name) ? await readFile(path.resolve(root, name)) : undefined;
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

/** The theme's `colors`, by VS Code's key. */
const readColors = async (name: TinyThemeName, root: string) => {
  const read = await (isFile(name) ? readFile(path.resolve(root, name)) : readBundled(name));
  const colors = (read as { colors?: Record<string, unknown> } | undefined)?.colors ?? {};
  const byKey = (key: string) => {
    return Object.hasOwn(colors, key) ? parse(String(colors[key])) : undefined;
  };
  /** The ones it has of `keys`. */
  const all = (...keys: string[]) => {
    return keys.map(byKey).filter((color) => color !== undefined);
  };
  return { byKey, all };
};

type ThemeColors = Awaited<ReturnType<typeof readColors>>;

/** The colors that the app maps itself: each a key of the theme's, or a CSS color. */
const readMapped = ({ name: theme, colors = {} }: ResolvedTheme, { byKey }: ThemeColors) => {
  const entries = Object.entries(colors).map(([name, value]) => {
    const color = byKey(value) ?? parse(value);
    if (!color) {
      throw new Error(`[tiny] "${value}", for ${name}, is neither a color that the theme ${theme} has nor a CSS color`);
    }
    return [name, color];
  });
  return Object.fromEntries(entries) as Partial<Record<TinyThemeColor, Color>>;
};

/** The tokens' colors, from a theme for light or dark. */
const toTokens = async (theme: ResolvedTheme, scheme: Scheme, root: string) => {
  const colors = await readColors(theme.name, root);
  const mapped = readMapped(theme, colors);

  const page = mapped['background-color'] ?? colors.byKey('editor.background');
  const foreground = mapped.color ?? colors.all('editor.foreground', 'foreground')[0];
  if (!page || !foreground) {
    throw new Error(`[tiny] The theme ${theme.name} has no editor.background or editor.foreground in its colors`);
  }
  const background = over(page, scheme === 'light' ? WHITE : BLACK);
  const color = over(foreground, background);

  // What's mixed into a background to set something apart from it. In the dark as light as the text, but in the
  // background's hue: `ayu-mirage`'s cream text on its blue would make a muddy gray
  const tint = (background: Color, text: Color, alpha: number): Color => {
    return scheme === 'light' ? { ...text, alpha } : { ...toOklch(background), l: toOklch(text).l, alpha };
  };
  const mixed = (alpha: number) => tint(background, color, alpha);

  // The first that shows on the page
  const pick = (keys: string[], contrast: number) => {
    const found = colors.all(...keys).map((color) => over(color, background));
    return found.find((color) => wcagContrast(color, background) >= contrast);
  };
  // The first that text can be read on, and that `shows` as it should. As the theme has it, so one that's translucent
  // still is
  const surface = (keys: string[], shows: (color: Color) => boolean, fallback: Color) => {
    const found = colors.all(...keys).find((candidate) => {
      const shown = over(candidate, background);
      return wcagContrast(color, shown) >= TEXT_CONTRAST && shows(shown);
    });
    return found ?? fallback;
  };
  // The text's color, unless it can't be read there, as on a button that the app gives the theme's loudest color
  const labelOn = (background: Color) => {
    return wcagContrast(color, background) >= MARK_CONTRAST ? color : mostContrasting(background, [WHITE, BLACK]);
  };

  const accents = ['textLink.foreground', 'button.background', 'focusBorder', 'badge.background', 'terminal.ansiBlue'];
  // A paler one of the theme's rather than tiny's own: `ayu-light`'s orange, for one
  const accent = over(
    mapped['accent-color'] ?? pick(accents, MARK_CONTRAST) ?? pick(accents, FILL_CONTRAST) ?? ACCENT,
    background,
  );
  const onAccent = mapped['on-accent-color'] ?? mostContrasting(accent, [WHITE, BLACK]);
  const checked = over(mapped['checked-background-color'] ?? accent, background);

  const card = over(
    mapped['card-background-color'] ??
      surface(['editorHoverWidget.background', 'editorWidget.background', 'menu.background'], () => true, background),
    background,
  );
  const tooltip = over(mapped['tooltip-background-color'] ?? card, background);
  // On the page and in a popup
  const button = over(
    mapped['button-background-color'] ??
      surface(
        ['button.secondaryBackground'],
        (shown) => [background, card].every((behind) => wcagContrast(shown, behind) >= BUTTON_CONTRAST),
        mixed(0.16),
      ),
    background,
  );
  // Not much of a difference either: a file's is large. In light, it's often as the page is, with only a border
  const input = surface(
    ['input.background', 'dropdown.background'],
    (shown) => {
      const contrast = wcagContrast(shown, background);
      return contrast <= INPUT_MAX_CONTRAST && (scheme === 'light' || contrast >= HINT_CONTRAST);
    },
    scheme === 'light' ? background : mixed(0.05),
  );

  const bar = over(
    mapped['navigation-background-color'] ??
      colors.all('activityBar.background', 'sideBar.background')[0] ??
      background,
    background,
  );
  const labels = [...colors.all('activityBar.foreground', 'sideBarTitle.foreground'), color].map((color) =>
    over(color, bar),
  );
  const label = over(
    mapped['navigation-color'] ??
      labels.find((color) => wcagContrast(color, bar) >= TEXT_CONTRAST) ??
      mostContrasting(bar, [...labels, WHITE, BLACK]),
    bar,
  );
  const mixedInBar = (alpha: number) => over(tint(bar, label, alpha), bar);

  const tokens: Record<TinyThemeColor, Color> = {
    'faded-color': { ...color, alpha: 0.62 },
    'on-accent-color': onAccent,
    'faded-accent-color': over({ ...accent, alpha: 0.3 }, background),
    'critical-color':
      pick(['errorForeground', 'editorError.foreground', 'terminal.ansiRed'], MARK_CONTRAST) ?? CRITICAL[scheme],
    'border-color': mixed(0.125),
    'faded-border-color': mixed(0.075),
    'focus-border-color': pick(['focusBorder', ...accents], MARK_CONTRAST) ?? { ...color, alpha: 0.62 },
    'selected-background-color': surface(
      ['list.activeSelectionBackground', 'list.inactiveSelectionBackground', 'list.hoverBackground'],
      (shown) => wcagContrast(shown, background) >= HINT_CONTRAST,
      mixed(0.05),
    ),
    'today-background-color': mixed(0.1),
    'input-background-color': over(input, background),
    'button-color': labelOn(button),
    'checked-color': mapped['checked-background-color'] ? mostContrasting(checked, [WHITE, BLACK]) : onAccent,
    'tooltip-color': labelOn(tooltip),
    'overlay-color': { ...background, alpha: 0.7 },
    'navigation-hover-background-color': mixedInBar(0.08),
    'navigation-active-background-color': mixedInBar(0.16),
    // In many themes the navigation's background is the page's: a line between them, as between a list and its item
    'navigation-border-color': wcagContrast(bar, background) < EDGE_CONTRAST ? mixedInBar(0.125) : TRANSPARENT,
    'navigation-focus-border-color': { ...label, alpha: 0.5 },
    ...mapped,
    // The app's own too, but opaque: something else shows through otherwise
    'background-color': background,
    color,
    'accent-color': accent,
    'checked-background-color': checked,
    'card-background-color': card,
    'tooltip-background-color': tooltip,
    'button-background-color': button,
    'navigation-background-color': bar,
    'navigation-color': label,
  };
  return tokens;
};

/** The CSS that gives the tokens the themes' colors, or none without a theme. */
export const themeCss = async (options: ResolvedOptions, root: string) => {
  const themes = await Promise.all(
    SCHEMES.flatMap((scheme) => {
      const theme = options.theme[scheme];
      return theme ? [toTokens(theme, scheme, root)] : [];
    }),
  );
  const [first] = themes;
  if (!first) {
    return '';
  }
  const names = Object.keys(first) as TinyThemeColor[];
  const lines = names.map((name) => {
    const values = themes.map((colors) => toHex(colors[name]));
    // With one theme, the admin's `color-scheme` is only that
    const value = values.length > 1 ? `light-dark(${values.join(', ')})` : values[0];
    return `  --tiny-${name}: ${value};`;
  });
  // The class twice, to win over tiny's own tokens, in `tiny.scss`, wherever the bundler puts the two
  return ['.tiny-backend.tiny-backend {', ...lines, '}'].join('\n');
};
