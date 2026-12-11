/** `virtual:tiny/backend`: whether the backend is embedded. */
import type { ResolvedOptions } from '../options.js';

const ID = 'virtual:tiny/backend';
const RESOLVED_ID = '\0' + ID;

export const resolveBackendModule = (id: string) => {
  return id === ID ? RESOLVED_ID : undefined;
};

export const loadBackendModule = (id: string, options: ResolvedOptions) => {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [`export const embedded = ${JSON.stringify(options.backend)};`, ''].join('\n');
};
