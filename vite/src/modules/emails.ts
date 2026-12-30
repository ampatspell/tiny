/** `virtual:tiny/emails`: the app's emails, from its `emails.ts`. For the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const emailsModule = defineVirtualModule('virtual:tiny/emails', () => {
  return dedent`
    /**
     * The app's emails, by name: the default export of \`emails.ts\`, or none. Read when it's called, as an email's
     * component can import the backend's server module, which imports this one: in a build, \`emails.ts\` may not have
     * run yet as this does.
     */
    export const getEmails = () => ${appDefault('emails.ts')} ?? {};
  `;
});
