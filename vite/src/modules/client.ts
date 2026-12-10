/** `virtual:tiny/client`: what the backend needs in the browser. */
import { EXTENSIONS_DIR } from '../constants.js';
import { backendBase, type ResolvedOptions } from '../options.js';

const ID = 'virtual:tiny/client';
const RESOLVED_ID = '\0' + ID;

export function resolveClientModule(id: string) {
  return id === ID ? RESOLVED_ID : undefined;
}

export function loadClientModule(id: string, options: ResolvedOptions) {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    `export const backendBase = ${JSON.stringify(backendBase(options))};`,
    `export const embedded = ${JSON.stringify(options.backend)};`,
    // Optional: a glob, so an app without the file still builds. import.meta.glob inside a virtual
    // module must use root-relative ("/…") patterns.
    `const resourceModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/resources.ts`)}, { eager: true, import: 'default' });`,
    'export const resources = Object.values(resourceModules)[0] ?? [];',
    // Only its `preview`: the thumbnails themselves are made on the server
    `const thumbnailModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/thumbnails.ts`)}, { eager: true, import: 'default' });`,
    "export const preview = Object.values(thumbnailModules)[0]?.preview ?? 'original';",
    '',
  ].join('\n');
}
