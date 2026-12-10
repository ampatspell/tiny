/**
 * `virtual:tiny/server`: what the backend needs on the server. Server-only, with the app's
 * migrations (`migrations/*.ts`), thumbnails (`thumbnails.ts`), roles (`roles.ts`) and `logging`.
 */
import { EXTENSIONS_DIR } from '../constants.js';
import type { ResolvedOptions } from '../options.js';

const ID = 'virtual:tiny/server';
const RESOLVED_ID = '\0' + ID;

export function resolveServerModule(id: string) {
  return id === ID ? RESOLVED_ID : undefined;
}

export function loadServerModule(id: string, options: ResolvedOptions) {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    // Bundled, so they are there in production too (the build has no `src/`).
    `const modules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/migrations/*.ts`)}, { eager: true });`,
    "/** The app's migrations, keyed by file name without extension. */",
    'export const migrations = Object.fromEntries(',
    "  Object.entries(modules).map(([file, migration]) => [file.slice(file.lastIndexOf('/') + 1, -'.ts'.length), migration]),",
    ');',
    // Optional, as `resources.ts`
    `const thumbnailModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/thumbnails.ts`)}, { eager: true, import: 'default' });`,
    "/** The app's thumbnails: from the default export of `thumbnails.ts`, or none. */",
    'export const thumbnails = Object.values(thumbnailModules)[0]?.thumbnails ?? {};',
    `const roleModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/roles.ts`)}, { eager: true, import: 'default' });`,
    "/** The app's roles, the default ones included: from the default export of `roles.ts`, or `undefined` for the default ones. */",
    'export const roles = Object.values(roleModules)[0]?.roles;',
    '/** What the server logs: `tiny({ logging })`. */',
    `export const logging = ${JSON.stringify(options.logging ?? false)};`,
    '',
  ].join('\n');
}
