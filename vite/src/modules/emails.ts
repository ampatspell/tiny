/** `virtual:tiny/emails`: the app's emails, from its `emails.ts`. For the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const emailsModule = defineVirtualModule('virtual:tiny/emails', () => {
  return dedent`
    /** The app's emails, by name: the default export of \`emails.ts\`, or none. */
    export const emails = ${appDefault('emails.ts')} ?? {};
  `;
});
