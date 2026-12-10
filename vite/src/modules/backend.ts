/** `virtual:tiny/backend`: where the backend is mounted, and whether it is embedded. */
import { backendBase, type ResolvedOptions } from '../options.js';

const ID = 'virtual:tiny/backend';
const RESOLVED_ID = '\0' + ID;

export function resolveBackendModule(id: string) {
  return id === ID ? RESOLVED_ID : undefined;
}

export function loadBackendModule(id: string, options: ResolvedOptions) {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    `export const backendBase = ${JSON.stringify(backendBase(options))};`,
    `export const embedded = ${JSON.stringify(options.backend)};`,
    '',
  ].join('\n');
}
