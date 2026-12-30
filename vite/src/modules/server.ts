/** `virtual:tiny/server`: the app's `server.ts`, all its exports. For the server only. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

/** The id the backend imports the app's `server.ts` by. */
export const SERVER_MODULE = 'virtual:tiny/server';

export const serverModule = defineVirtualModule(SERVER_MODULE, () => {
  return dedent`
    /**
     * The app's \`server.ts\`, all its exports, or none. Read when it's called, as \`server.ts\` can import the backend's
     * server module, which imports this one: in a build, not even its module object may be there yet as this runs.
     */
    export const getServer = () => ${appModule('server.ts')} ?? {};
  `;
});
