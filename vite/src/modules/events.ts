/** `virtual:tiny/events`: the app's events, from its `events.ts`. For the client and the server. */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const eventsModule = defineVirtualModule('virtual:tiny/events', () => {
  return dedent`
    /** The app's events: the default export of \`events.ts\`, or \`undefined\` without one. */
    export const events = ${appDefault('events.ts')};
  `;
});
