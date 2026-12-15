/** `virtual:tiny/errors`: the app's `errors.ts`, all its exports. For the server and the browser both. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

export const errorsModule = defineVirtualModule('virtual:tiny/errors', () => {
  return dedent`
    /** The app's \`errors.ts\`, all its exports, or none. */
    export const errors = ${appModule('errors.ts')} ?? {};
  `;
});
