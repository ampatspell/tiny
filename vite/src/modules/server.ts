/** `virtual:tiny/server`: the app's `server.ts`, all its exports. For the server only. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

/** The id the backend imports the app's `server.ts` by. */
export const SERVER_MODULE = 'virtual:tiny/server';

export const serverModule = defineVirtualModule(SERVER_MODULE, () => {
  return dedent`
    /** The app's \`server.ts\`, all its exports, or none. */
    export const server = ${appModule('server.ts')} ?? {};
  `;
});
