/**
 * `virtual:tiny/config`: the app's `config.ts`, `defineTiny()` with its roles, events, thumbnails, who may see which
 * pages, emails, `onError` and what the server logs. For the server and the browser both: in the browser, the emails' components are empty.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const configModule = defineVirtualModule('virtual:tiny/config', () => {
  return dedent`
    const config = ${appDefault('config.ts')} ?? {};
    /** The app's roles, the default ones included, or \`undefined\` for the default ones. */
    export const roles = config.roles?.roles;
    /** The app's events: whether visitors not signed in get them; \`undefined\` without them. */
    export const events = config.events;
    /** The app's thumbnails, or none. */
    export const thumbnails = config.thumbnails?.types ?? {};
    /** The variant a file's \`url\` is of. */
    export const preview = config.thumbnails?.preview ?? 'original';
    /** Who may see which pages, or \`undefined\` for the backend's default. */
    export const validate = config.validate;
    /** The app's emails, by name, or none. */
    export const emails = config.emails ?? {};
    /** What the app reports caught errors with, or \`undefined\`. */
    export const onError = config.onError;
    /** What the server logs as it happens. */
    export const logging = config.logging ?? false;
  `;
});
