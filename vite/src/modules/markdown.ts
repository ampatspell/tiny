/**
 * `virtual:tiny/markdown`: the components markdown can use, and its variants' options, from the app's `markdown.ts`. For
 * the client and the server.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const markdownModule = defineVirtualModule('virtual:tiny/markdown', () => {
  return dedent`
    const { components = {}, variants: named, ...options } = ${appDefault('markdown.ts')} ?? {};

    /** The components markdown can use, by name: those of the default export of \`markdown.ts\`, or none. */
    export { components };

    /** The variants' options, by name: \`variants\`, or without it, the options beside \`components\`, as \`default\`'s. */
    export const variants = named ?? { default: options };
  `;
});
