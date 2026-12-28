import { theme } from 'virtual:tiny/theme';
import { run } from './utils/utils';
import { defaultTheme, type ThemeColors, type Themes } from './theme';

/** The theme: the app's `src/tiny/theme.ts`, with tiny's own for what it leaves out, or for all of it. */
export const themes = defaultTheme(theme as Themes | undefined);

/** The one the admin always is, if the theme has only light, or only dark; `undefined` if it has both. */
export const onlyScheme = run(() => {
  if (!themes.light) {
    return 'dark';
  }
  if (!themes.dark) {
    return 'light';
  }
  return undefined;
});

// Of only one, it's both
const light = (themes.light ?? themes.dark)!;
const dark = themes.dark ?? light;

const { load, ...font } = themes.font;

/** What's loaded from Google Fonts for the theme's font, or `false` for nothing. */
export const themeFonts = load;

// Mixed into the page to set something apart from it: the text's, or in the dark one as light in the page's hue, as cream
// text on a blue page would make a muddy gray. Not `oklch(… 0.9 c h)`: Chrome drops the hue of a page that's nearly gray,
// as tiny's is, and makes it pink
const tint = { light: 'var(--tiny-color)', dark: 'oklab(from var(--tiny-background-color) 0.9 a b)' };

// Makes one value of a light and a dark one
type Choose = (light: string, dark: string) => string;

const toColors = (choose: Choose) => {
  const names = Object.keys(light.colors) as (keyof ThemeColors)[];
  return {
    'tint-color': choose(tint.light, tint.dark),
    ...Object.fromEntries(names.map((name) => [name, choose(light.colors[name]!, dark.colors[name]!)])),
  };
};

// A card's, a tooltip's and a screen's. In the dark, where a shadow hardly shows, with a line around it
const toShadow = (choose: Choose) => {
  return [
    `0px 0px 0px 1px ${choose('transparent', 'var(--tiny-border-color)')}`,
    `0px 4px 6px -2px ${choose('rgb(16 24 40 / 0.06)', 'rgb(0 0 0 / 0.24)')}`,
    `0px 12px 32px -4px ${choose('rgb(16 24 40 / 0.14)', 'rgb(0 0 0 / 0.56)')}`,
    `0px 2px 8px 0px ${choose('rgb(0 0 0 / 0.12)', 'rgb(0 0 0 / 0.48)')}`,
  ].join(', ');
};

// For the app's own pages, whose styles can set a token on `:root` instead, wherever they are; and for the admin, whose
// tokens are its own, so that one an app sets on `:root` doesn't change it
const toRule = (tokens: Record<string, string>) => {
  const declarations = Object.entries(tokens).map(([name, value]) => `--tiny-${name}: ${value};`);
  return `:where(:root), .tiny-backend { ${declarations.join(' ')} }`;
};

const toTokens = (choose: Choose) => {
  return { ...toColors(choose), shadow: toShadow(choose) };
};

const toBoth: Choose = (light, dark) => {
  return light === dark ? light : `light-dark(${light}, ${dark})`;
};

/**
 * The styles that set tiny's design tokens, on every page and in the admin. Colors are light or dark, whichever
 * `color-scheme` says where they're used, or those of the only one the theme has. A build doesn't see them, to make
 * `light-dark()` work in older browsers: those get the light ones.
 */
export const themeStyles = [
  toRule({ ...font, ...toTokens((light, dark) => (onlyScheme === 'dark' ? dark : light)) }),
  ...(onlyScheme ? [] : [`@supports (color: light-dark(#000, #fff)) { ${toRule(toTokens(toBoth))} }`]),
].join('\n');
