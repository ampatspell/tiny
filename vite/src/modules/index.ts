/**
 * The plugin's virtual modules, each in `modules/`:
 * - `virtual:tiny/backend`, whether the backend is embedded;
 * - `virtual:tiny/thumbnails`, the variant files are previewed as;
 * - `virtual:tiny/roles`, users' roles;
 * - `virtual:tiny/resources`, the app's resources: a module of its own, as they extend the backend's modules;
 * - `virtual:tiny/validate`, who may see which pages: a module of its own, as it imports the backend's;
 * - `virtual:tiny/server`, what the backend needs on the server.
 */
import { loadBackendModule, resolveBackendModule } from './backend.js';
import { loadResourcesModule, resolveResourcesModule } from './resources.js';
import { loadRolesModule, resolveRolesModule } from './roles.js';
import { loadServerModule, resolveServerModule } from './server.js';
import { loadThumbnailsModule, resolveThumbnailsModule } from './thumbnails.js';
import { loadValidateModule, resolveValidateModule } from './validate.js';
import type { ResolvedOptions } from '../options.js';

/** The id of one of the virtual modules, if `id` imports one. */
export const resolveVirtualModule = (id: string) => {
  return (
    resolveBackendModule(id) ??
    resolveThumbnailsModule(id) ??
    resolveRolesModule(id) ??
    resolveResourcesModule(id) ??
    resolveValidateModule(id) ??
    resolveServerModule(id)
  );
};

/** The code of one of the virtual modules, if `id` is one. */
export const loadVirtualModule = (id: string, options: ResolvedOptions) => {
  return (
    loadBackendModule(id, options) ??
    loadThumbnailsModule(id) ??
    loadRolesModule(id) ??
    loadResourcesModule(id) ??
    loadValidateModule(id) ??
    loadServerModule(id, options)
  );
};
