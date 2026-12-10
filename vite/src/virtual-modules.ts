/**
 * The plugin's virtual modules:
 * - `virtual:tiny/client`, what the backend needs in the browser;
 * - `virtual:tiny/server`, what it needs on the server;
 * - a `$app/paths` for the embedded backend's own code, mounted under its route.
 */
import path from 'node:path';
import type { Mount } from './backend-mount.js';
import { BACKEND_ROUTE, EXTENSIONS_DIR } from './constants.js';
import type { ResolvedOptions } from './options.js';

const CLIENT_ID = 'virtual:tiny/client';
const RESOLVED_CLIENT_ID = '\0' + CLIENT_ID;
/** Server-only virtual module with the app's migrations (`migrations/*.ts`), thumbnails (`thumbnails.ts`) and `logging`. */
const SERVER_ID = 'virtual:tiny/server';
const RESOLVED_SERVER_ID = '\0' + SERVER_ID;
const APP_PATHS = '$app/paths';
const RESOLVED_BACKEND_PATHS = '\0tiny:backend-paths';
const KIT_APP_PATHS = /[\\/]@sveltejs[\\/]kit[\\/]src[\\/]runtime[\\/]app[\\/]paths(?:[\\/]index\.js)?$/;

/** Where the backend is mounted: `''` when standalone. */
function backendBase(options: ResolvedOptions) {
  return options.backend ? BACKEND_ROUTE : '';
}

/** The id of one of the virtual modules, if `id` imports one. */
export function resolveVirtualModule(id: string, importer: string | undefined, mount: Mount | undefined) {
  if (id === CLIENT_ID) {
    return RESOLVED_CLIENT_ID;
  }
  if (id === SERVER_ID) {
    return RESOLVED_SERVER_ID;
  }
  // Backend code writes `resolve('/about')` against its own route ids; when embedded,
  // give it a `$app/paths` whose `resolve` prefixes the mount point.
  // (SvelteKit aliases `$app/paths` to its runtime before plugins see it, so match both)
  if (
    (id === APP_PATHS || KIT_APP_PATHS.test(id)) &&
    mount &&
    importer?.split('?', 1)[0].startsWith(mount.pkg + path.sep)
  ) {
    return RESOLVED_BACKEND_PATHS;
  }
  return undefined;
}

/** The code of one of the virtual modules, if `id` is one. */
export function loadVirtualModule(id: string, options: ResolvedOptions) {
  if (id === RESOLVED_CLIENT_ID) {
    return clientModule(options);
  }
  if (id === RESOLVED_SERVER_ID) {
    return serverModule(options);
  }
  if (id === RESOLVED_BACKEND_PATHS) {
    return backendPathsModule(options);
  }
  return undefined;
}

function clientModule(options: ResolvedOptions) {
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

function serverModule(options: ResolvedOptions) {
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
    '/** What the server logs: `tiny({ logging })`. */',
    `export const logging = ${JSON.stringify(options.logging ?? false)};`,
    '',
  ].join('\n');
}

function backendPathsModule(options: ResolvedOptions) {
  return [
    `import { resolve as resolveRoute } from ${JSON.stringify(APP_PATHS)};`,
    `export * from ${JSON.stringify(APP_PATHS)};`,
    `const mount = ${JSON.stringify(backendBase(options))};`,
    '/** `resolve()` for backend route ids/paths (`/about`), mounted under the backend route. */',
    'export function resolve(id, ...rest) {',
    '  return resolveRoute(/^\\/(?=$|[?#])/.test(id) ? mount + id.slice(1) : mount + id, ...rest);',
    '}',
    '',
  ].join('\n');
}
