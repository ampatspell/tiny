/** `virtual:tiny/theme`: how the admin looks, light and dark, from the app's `theme.ts`. For the client and the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const themeModule = defineVirtualModule('virtual:tiny/theme', () => {
  return dedent`
    /** The default export of the app's \`theme.ts\`, or \`undefined\` for the backend's own themes. */
    export const theme = ${appDefault('theme.ts')};
  `;
});
