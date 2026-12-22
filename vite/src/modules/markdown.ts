/**
 * `virtual:tiny/markdown`: the components markdown can use, and how it highlights code, from the app's `markdown.ts`. For
 * the client and the server.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const markdownModule = defineVirtualModule('virtual:tiny/markdown', () => {
  return dedent`
    const { components = {}, highlight } = ${appDefault('markdown.ts')} ?? {};

    /** The components markdown can use, by name: those of the default export of \`markdown.ts\`, or none. */
    export { components };

    /** How markdown highlights code: the default export's \`highlight\`, its default and named themes, or \`false\`. */
    export { highlight };
  `;
});
