/** `virtual:tiny/theme` and `virtual:tiny/theme.css`: the admin's colors, from the themes in `tiny({ theme })`. */
import dedent from 'dedent';
import { themeCss, themeSchemes } from '../theme.js';
import { defineVirtualModule } from './define.js';

export const themeModule = defineVirtualModule('virtual:tiny/theme', (options) => {
  return dedent`
    /** Which of light and dark the admin has. */
    export const schemes = ${JSON.stringify(themeSchemes(options))};
  `;
});

export const themeCssModule = defineVirtualModule('virtual:tiny/theme.css', themeCss);
