/** A `$app/paths` for the embedded backend's own code, mounted under its route. */
import path from 'node:path';
import type { Mount } from '../mounts/index.js';
import { backendBase, type ResolvedOptions } from '../options.js';

const APP_PATHS = '$app/paths';
const RESOLVED_ID = '\0tiny:backend-paths';
const KIT_APP_PATHS = /[\\/]@sveltejs[\\/]kit[\\/]src[\\/]runtime[\\/]app[\\/]paths(?:[\\/]index\.js)?$/;

/**
 * Backend code writes `resolve('/about')` against its own route ids; when embedded, give it a
 * `$app/paths` whose `resolve` prefixes the mount point. (SvelteKit aliases `$app/paths` to its
 * runtime before plugins see it, so match both)
 */
export function resolveBackendPathsModule(id: string, importer: string | undefined, mount: Mount | undefined) {
  if (
    (id === APP_PATHS || KIT_APP_PATHS.test(id)) &&
    mount &&
    importer?.split('?', 1)[0].startsWith(mount.pkg + path.sep)
  ) {
    return RESOLVED_ID;
  }
  return undefined;
}

export function loadBackendPathsModule(id: string, options: ResolvedOptions) {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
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
