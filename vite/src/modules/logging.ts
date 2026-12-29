/** `virtual:tiny/logging`: what the server logs, and in which time zone, from `tiny({ logging })`. */
import dedent from 'dedent';
import { defineVirtualModule } from './define.js';

export const loggingModule = defineVirtualModule('virtual:tiny/logging', (options) => {
  return dedent`
    /** What the server logs, and in which time zone: \`tiny({ logging })\`. */
    export const logging = ${JSON.stringify(options.logging)};
  `;
});
