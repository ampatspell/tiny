/** `virtual:tiny/roles`: users' roles, from the app's `roles.ts`. For the client and the server. */
import { EXTENSIONS_DIR } from '../constants.js';

const ID = 'virtual:tiny/roles';
const RESOLVED_ID = '\0' + ID;

export const resolveRolesModule = (id: string) => {
  return id === ID ? RESOLVED_ID : undefined;
};

export const loadRolesModule = (id: string) => {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    // Optional: a glob, so an app without the file still builds; import.meta.glob inside a virtual module must use
    // root-relative ("/…") patterns.
    `const modules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/roles.ts`)}, { eager: true, import: 'default' });`,
    "/** The app's roles, the default ones included: from the default export of `roles.ts`, or `undefined` for the default ones. */",
    'export const roles = Object.values(modules)[0]?.roles;',
    '',
  ].join('\n');
};
