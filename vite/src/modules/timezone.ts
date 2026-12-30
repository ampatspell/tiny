/** `virtual:tiny/timezone`: the app's time zone, from `tiny({ timezone })`. */
import dedent from 'dedent';
import { defineVirtualModule } from './define.js';

export const timezoneModule = defineVirtualModule('virtual:tiny/timezone', (options) => {
  return dedent`
    /** The app's time zone, \`tiny({ timezone })\`, or \`undefined\`. */
    export const timezone = ${JSON.stringify(options.timezone)};
  `;
});
