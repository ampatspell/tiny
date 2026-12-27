/**
 * What `tiny({ theme })` says, for the admin:
 * - `virtual:tiny/theme`, which of light and dark it has, and the themes of its highlighted code;
 * - `virtual:tiny/theme.css`, its colors, from the themes;
 * - `virtual:tiny/theme/light` and `virtual:tiny/theme/dark`, a theme that's the app's own file, for its code.
 */
import dedent from 'dedent';
import type { ResolvedOptions } from '../options.js';
import { isFile, ownTheme, SCHEMES, themeCss, themeSchemes, type Scheme } from '../theme.js';
import { defineVirtualModule } from './define.js';

const ownThemeId = (scheme: Scheme) => {
  return `virtual:tiny/theme/${scheme}`;
};

/** Code for the list of the themes, the light one first: a name of Shiki's, or a function that imports the app's own. */
const codeThemes = (options: ResolvedOptions) => {
  const themes = SCHEMES.flatMap((scheme) => {
    const theme = options.theme[scheme];
    if (!theme) {
      return [];
    }
    return [isFile(theme.name) ? `() => import(${JSON.stringify(ownThemeId(scheme))})` : JSON.stringify(theme.name)];
  });
  return themes.length ? `[${themes.join(', ')}]` : 'undefined';
};

export const themeModule = defineVirtualModule('virtual:tiny/theme', (options) => {
  return dedent`
    /** Which of light and dark the admin has. */
    export const schemes = ${JSON.stringify(themeSchemes(options))};
    /** The themes of its highlighted code, the light one first, or \`undefined\` for tiny's. */
    export const code = ${codeThemes(options)};
  `;
});

export const themeCssModule = defineVirtualModule('virtual:tiny/theme.css', themeCss);

export const ownThemeModules = SCHEMES.map((scheme) => {
  return defineVirtualModule(ownThemeId(scheme), async (options, root) => {
    return `export default ${JSON.stringify(await ownTheme(options, root, scheme))};`;
  });
});
