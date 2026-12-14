/** `virtual:tiny/dashboard`: the admin's dashboard, from the app's `dashboard.svelte`. For the client and the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const dashboardModule = defineVirtualModule('virtual:tiny/dashboard', () => {
  return dedent`
    /** The admin's dashboard: the component of \`dashboard.svelte\`, or \`undefined\` for the backend's placeholder. */
    export const dashboard = ${appDefault('dashboard.svelte')};
  `;
});
