/**
 * `virtual:tiny/validate`: who may see which pages, from the app's `validate.ts`. A module of its own: the app's
 * `validate.ts` imports the backend's `validate`, so that can't import it without a cycle.
 */
import { EXTENSIONS_DIR } from '../constants.js';

const ID = 'virtual:tiny/validate';
const RESOLVED_ID = '\0' + ID;

export const resolveValidateModule = (id: string) => {
  return id === ID ? RESOLVED_ID : undefined;
};

export const loadValidateModule = (id: string) => {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    // Optional: a glob, so an app without the file still builds; import.meta.glob inside a virtual module must use
    // root-relative ("/…") patterns.
    `const modules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/validate.ts`)}, { eager: true, import: 'default' });`,
    "/** The default export of the app's `validate.ts`, or `undefined` for the backend's default. */",
    'export const validate = Object.values(modules)[0];',
    '',
  ].join('\n');
};
