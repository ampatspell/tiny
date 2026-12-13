/** `virtual:tiny/markdown`: the components markdown can use, from the app's `markdown.ts`. For the client and the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const markdownModule = defineVirtualModule('virtual:tiny/markdown', () => {
  return dedent`
    /** The components markdown can use, by name: the default export of \`markdown.ts\`, or none. */
    export const components = ${appDefault('markdown.ts')} ?? {};
  `;
});
