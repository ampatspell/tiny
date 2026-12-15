import { log } from '@clack/prompts';
import { hasAppFile } from '../../../files.js';
import { EMAILS_DIR } from '../../../paths.js';
import { addEntry, checkFree, EMAILS } from '../edits/define.js';
import { isIdentifier, type Generator } from '../generator.js';

/** The template an email is made from: its component, and its entry in `emails.ts`. */
const TEMPLATE = 'email';

/** The layout the app's emails render in, which `tiny generate bootstrap` copies. */
const LAYOUT = `${EMAILS_DIR}/layout.svelte`;

/** Why `name` can't name an email, if it can't: `email` and `layout` are taken in `emails.ts` and its folder. */
const validate = (name: string) => {
  if (!isIdentifier(name) || name === 'email' || name === 'layout') {
    return `${name} can't name an email: lower case letters and digits, starting with a letter`;
  }
  return undefined;
};

/**
 * `tiny generate email <name>`: adds an email to the app, named as given or asked for. Its component,
 * `src/tiny/emails/<name>.svelte`, in the app's layout; and its entry in `src/tiny/emails.ts`, with a sample.
 */
export const email: Generator = {
  hint: 'an email: its component, and its entry in src/tiny/emails.ts',
  description: [
    "Adds src/tiny/emails/<name>.svelte, in the emails' layout, and defines it in src/tiny/emails.ts, with a",
    'sample. Asks for the name (a-z, 0-9) if not given.',
  ].join('\n'),
  name: { label: 'name', placeholder: 'invite', validate },
  run: async ({ workspace, name = '' }) => {
    const { root } = workspace;
    checkFree(root, EMAILS, TEMPLATE, name);
    await workspace.copy(TEMPLATE, name);
    addEntry(workspace, EMAILS, TEMPLATE, name);
    if (!hasAppFile(root, LAYOUT)) {
      const component = `${EMAILS_DIR}/${name}.svelte`;
      log.warn(`${component} renders in ${LAYOUT}, which the app doesn't have: tiny generate bootstrap copies it`);
    }
  },
};
