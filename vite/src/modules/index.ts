/**
 * The plugin's virtual modules, each in `modules/`:
 * - `virtual:tiny/backend`, where the backend is mounted;
 * - `virtual:tiny/thumbnails`, the variant files are previewed as;
 * - `virtual:tiny/roles`, users' roles;
 * - `virtual:tiny/resources`, the app's resources: a module of its own, as they extend the backend's modules;
 * - `virtual:tiny/server`, what the backend needs on the server;
 * - a `$app/paths` for the embedded backend's own code, mounted under its route.
 */
import type { Mount } from '../mounts/index.js';
import { loadBackendPathsModule, resolveBackendPathsModule } from './backend-paths.js';
import { loadBackendModule, resolveBackendModule } from './backend.js';
import { loadResourcesModule, resolveResourcesModule } from './resources.js';
import { loadRolesModule, resolveRolesModule } from './roles.js';
import { loadServerModule, resolveServerModule } from './server.js';
import { loadThumbnailsModule, resolveThumbnailsModule } from './thumbnails.js';
import type { ResolvedOptions } from '../options.js';

/** The id of one of the virtual modules, if `id` imports one. */
export function resolveVirtualModule(id: string, importer: string | undefined, mount: Mount | undefined) {
  return (
    resolveBackendModule(id) ??
    resolveThumbnailsModule(id) ??
    resolveRolesModule(id) ??
    resolveResourcesModule(id) ??
    resolveServerModule(id) ??
    resolveBackendPathsModule(id, importer, mount)
  );
}

/** The code of one of the virtual modules, if `id` is one. */
export function loadVirtualModule(id: string, options: ResolvedOptions) {
  return (
    loadBackendModule(id, options) ??
    loadThumbnailsModule(id) ??
    loadRolesModule(id) ??
    loadResourcesModule(id) ??
    loadServerModule(id, options) ??
    loadBackendPathsModule(id, options)
  );
}
