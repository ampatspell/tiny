/** `virtual:tiny/roles`: users' roles, and those that may upload files, from the app's `roles.ts`. For the client and the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const rolesModule = defineVirtualModule('virtual:tiny/roles', () => {
  return dedent`
    /** The app's roles, the default ones included: from the default export of \`roles.ts\`, or \`undefined\` for the default ones. */
    export const roles = ${appDefault('roles.ts')}?.roles;
    /** The app's roles that may upload files, besides \`admin\`: from the same export, or \`undefined\` for each but \`visitor\`. */
    export const uploads = ${appDefault('roles.ts')}?.uploads;
  `;
});
