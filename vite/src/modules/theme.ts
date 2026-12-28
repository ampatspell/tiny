/**
 * What `tiny({ theme })` sets, for light and for dark:
 * - `virtual:tiny/theme.css`, the admin's colors;
 * - `virtual:tiny/theme`, the themes of its highlighted code.
 */
import dedent from 'dedent';
import type { TinyThemeColors } from '../options.js';
import { defineVirtualModule } from './define.js';

/** The rules that set `colors` where the admin is `scheme`, picked in its dashboard or as the system is. */
const toRules = (scheme: 'light' | 'dark', colors: TinyThemeColors = {}) => {
  const declarations = Object.entries(colors)
    .map(([name, color]) => `--tiny-${name}: ${color};`)
    .join(' ');
  if (!declarations) {
    return '';
  }
  // Two classes, to win over tiny's own, in `tiny.scss`, wherever the bundler puts the two
  return dedent`
    .tiny-backend.scheme-${scheme} { ${declarations} }
    @media (prefers-color-scheme: ${scheme}) { .tiny-backend.scheme-system { ${declarations} } }
  `;
};

export const themeCssModule = defineVirtualModule('virtual:tiny/theme.css', ({ theme }) => {
  return [toRules('light', theme?.light?.colors), toRules('dark', theme?.dark?.colors)].join('\n');
});

export const themeModule = defineVirtualModule('virtual:tiny/theme', ({ theme }) => {
  const highlight = { light: theme?.light?.highlight, dark: theme?.dark?.highlight };
  return dedent`
    /** The themes of the admin's highlighted code, those that \`tiny({ theme })\` sets. */
    export const highlight = ${JSON.stringify(highlight)};
  `;
});
