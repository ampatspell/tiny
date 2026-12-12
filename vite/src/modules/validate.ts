/**
 * `virtual:tiny/validate`: who may see which pages, from the app's `validate.ts`. A module of its own: the app's
 * `validate.ts` imports the backend's `validate`, so that can't import it without a cycle.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const validateModule = defineVirtualModule('virtual:tiny/validate', () => {
  return dedent`
    /** The default export of the app's \`validate.ts\`, or \`undefined\` for the backend's default. */
    export const validate = ${appDefault('validate.ts')};
  `;
});
