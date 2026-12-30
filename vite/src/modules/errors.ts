/** `virtual:tiny/errors`: the app's `errors.ts`, all its exports. For the server and the browser both. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

export const errorsModule = defineVirtualModule('virtual:tiny/errors', () => {
  return dedent`
    /**
     * The app's \`errors.ts\`, all its exports, or none. Read when it's called, as \`errors.ts\` can import the backend's
     * modules, which import this one: in a build, not even its module object may be there yet as this runs.
     */
    export const getErrors = () => ${appModule('errors.ts')} ?? {};
  `;
});
