/**
 * `virtual:tiny/markdown`: the components markdown can use, how it highlights code, its theme, and its variants, from
 * the app's `markdown.ts`. For the client and the server.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const markdownModule = defineVirtualModule('virtual:tiny/markdown', () => {
  return dedent`
    const { components = {}, highlight, theme, variants = {} } = ${appDefault('markdown.ts')} ?? {};

    /** The components markdown can use, by name: those of the default export of \`markdown.ts\`, or none. */
    export { components };

    /** How markdown highlights code: the default export's \`highlight\`, its theme, or \`false\`. */
    export { highlight };

    /** The component markdown renders in: the default export's \`theme\`, if it has one. */
    export { theme };

    /** The other variants of markdown, by name, each with its own of these: the default export's \`variants\`, or none. */
    export { variants };
  `;
});
