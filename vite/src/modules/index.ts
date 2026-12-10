/**
 * The plugin's virtual modules, each in `modules/`:
 * - `virtual:tiny/client`, what the backend needs in the browser;
 * - `virtual:tiny/resources`, the app's resources;
 * - `virtual:tiny/server`, what it needs on the server;
 * - a `$app/paths` for the embedded backend's own code, mounted under its route.
 */
import type { Mount } from '../mounts/index.js';
import { loadBackendPathsModule, resolveBackendPathsModule } from './backend-paths.js';
import { loadClientModule, resolveClientModule } from './client.js';
import { loadResourcesModule, resolveResourcesModule } from './resources.js';
import { loadServerModule, resolveServerModule } from './server.js';
import type { ResolvedOptions } from '../options.js';

/** The id of one of the virtual modules, if `id` imports one. */
export function resolveVirtualModule(id: string, importer: string | undefined, mount: Mount | undefined) {
  return (
    resolveClientModule(id) ??
    resolveResourcesModule(id) ??
    resolveServerModule(id) ??
    resolveBackendPathsModule(id, importer, mount)
  );
}

/** The code of one of the virtual modules, if `id` is one. */
export function loadVirtualModule(id: string, options: ResolvedOptions) {
  return (
    loadClientModule(id, options) ??
    loadResourcesModule(id) ??
    loadServerModule(id, options) ??
    loadBackendPathsModule(id, options)
  );
}
