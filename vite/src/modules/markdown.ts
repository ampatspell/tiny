/**
 * `virtual:tiny/markdown`: the variants of markdown, each with its components, how it highlights code, and its theme,
 * from the app's `markdown.ts`. For the client and the server.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const markdownModule = defineVirtualModule('virtual:tiny/markdown', () => {
  return dedent`
    /** The variants of markdown, by name: the default export of \`markdown.ts\`, or none. */
    export const variants = ${appDefault('markdown.ts')} ?? {};
  `;
});
