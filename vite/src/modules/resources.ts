/**
 * `virtual:tiny/resources`: the app's resources (`resources.ts`). A module of its own, imported only by the backend's
 * registry: the app's resources extend the backend's modules (`ResourceEditor`), so any of those importing it would be
 * a cycle.
 */
import { EXTENSIONS_DIR } from '../constants.js';

const ID = 'virtual:tiny/resources';
const RESOLVED_ID = '\0' + ID;

export const resolveResourcesModule = (id: string) => {
  return id === ID ? RESOLVED_ID : undefined;
};

export const loadResourcesModule = (id: string) => {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    // Optional: a glob, so an app without the file still builds. import.meta.glob inside a virtual
    // module must use root-relative ("/…") patterns.
    `const resourceModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/resources.ts`)}, { eager: true, import: 'default' });`,
    'export const resources = Object.values(resourceModules)[0] ?? [];',
    '',
  ].join('\n');
};
