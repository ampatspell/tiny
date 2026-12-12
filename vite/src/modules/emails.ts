/** `virtual:tiny/emails`: the app's emails, from its `emails/*.svelte`, but for those starting with `_`. For the server. */
import dedent from 'dedent';
import { EMAILS_DIR } from '../constants.js';
import { defineVirtualModule } from './define.js';

export const emailsModule = defineVirtualModule('virtual:tiny/emails', () => {
  // A component starting with `_`, such as the layout, is one the emails render
  const patterns = JSON.stringify([`${EMAILS_DIR}/*.svelte`, `!${EMAILS_DIR}/_*.svelte`]);
  return dedent`
    const modules = import.meta.glob(${patterns}, { eager: true, import: 'default' });
    /** The app's emails' components, keyed by file name without extension. */
    export const emails = Object.fromEntries(
      Object.entries(modules).map(([file, component]) => [file.slice(file.lastIndexOf('/') + 1, -'.svelte'.length), component]),
    );
  `;
});
