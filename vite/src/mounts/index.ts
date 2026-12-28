import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { backendRouteFiles } from './backend-routes.js';
import { BACKEND_PACKAGE, LIB_PREFIX } from '../constants.js';
import { routesDir, type ResolvedOptions } from '../options.js';
import { rootErrorFile } from './root-error.js';
import { rootLayoutFile } from './root-layout.js';
import { clientHooksFile, serverHooksFile } from './hooks.js';
import { setVirtualFiles } from '../routes.js';

/** Where the backend's routes come from and where they are mirrored to. */
export type Mount = {
  /** The backend package's directory. */
  pkg: string;
  /** The backend's own `src/routes`. */
  source: string;
  /** The app's routes directory: the backend's `_admin` and `_public` are mirrored into it. */
  target: string;
};

/** The backend package's directory (real path), resolved from the host app. */
export const backendPackageDir = (root: string) => {
  const require = createRequire(path.join(root, 'package.json'));
  return path.dirname(require.resolve(`${BACKEND_PACKAGE}/package.json`));
};

/**
 * Registers the app's virtual files:
 * - the backend's `_admin` and `_public` route trees, mirrored at `<routes>/_admin/` and `<routes>/_public/`. Each
 *   virtual file only wraps
 *   the real one, so module ids under `src/routes` stay consistent for SvelteKit while the
 *   code lives in `@ampatspell/tiny`;
 * - a root `+layout.svelte`, `+error.svelte`, `src/hooks.server.ts` and `src/hooks.client.ts`, where the app has
 *   none of its own.
 */
export const registerVirtualFiles = (root: string, options: ResolvedOptions) => {
  if (!options.backend) {
    setVirtualFiles({});
    return undefined;
  }

  const pkg = backendPackageDir(root);
  const mount: Mount = {
    pkg,
    source: path.join(pkg, 'src', 'routes'),
    target: routesDir(root, options),
  };

  setVirtualFiles({
    ...backendRouteFiles(mount),
    ...rootLayoutFile(root, options),
    ...rootErrorFile(root, options),
    ...serverHooksFile(root),
    ...clientHooksFile(root),
  });
  return mount;
};

/**
 * The backend's `#lib/…` import from one of its routes, as a file in its `dist`, if there is one.
 *
 * The backend's routes import its lib as `#lib/…`, which the package maps to `src/lib`, while the
 * app imports `@ampatspell/tiny/…` from `dist`. Two copies of a module mean two of each context
 * (e.g. floaters set by `tiny.svelte`), so embedded routes use `dist` too.
 */
export const resolveBackendLib = (mount: Mount, id: string, importer: string | undefined) => {
  if (!id.startsWith(LIB_PREFIX) || !importer?.split('?', 1)[0].startsWith(mount.source + path.sep)) {
    return undefined;
  }
  const file = path.join(mount.pkg, 'dist', id.slice(LIB_PREFIX.length));
  return fs.existsSync(file) ? file : undefined;
};

/**
 * Vite's version query (`?v=…`) of a resolved id, or `''`. Vite adds it to the backend's files when the package is in
 * `node_modules`, and relative imports inherit it: a file imported with it and without is two modules.
 */
export const versionQuery = (id: string | undefined) => {
  const match = id?.match(/[?&](v=[\w-]+)/);
  return match ? `?${match[1]}` : '';
};
