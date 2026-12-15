/** `virtual:tiny/client`: the app's `client.ts`, all its exports, in the browser; none on the server. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

export const clientModule = defineVirtualModule('virtual:tiny/client', (options, consumer) => {
  // Not loaded on the server, where server-side rendering would run it: a browser SDK set up there would fail
  if (consumer === 'server') {
    return dedent`
      /** None on the server: the app's \`client.ts\` is loaded only in the browser. */
      export const client = {};
    `;
  }
  return dedent`
    /** The app's \`client.ts\`, all its exports, or none. */
    export const client = ${appModule('client.ts')} ?? {};
  `;
});
