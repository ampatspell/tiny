/**
 * The plugin's virtual modules, each in `modules/`:
 * - `virtual:tiny/backend`, whether the backend is embedded;
 * - `virtual:tiny/thumbnails`, the thumbnails made of images, and the variant files are previewed as;
 * - `virtual:tiny/roles`, users' roles;
 * - `virtual:tiny/events`, whether visitors who aren't signed in get events;
 * - `virtual:tiny/resources`, the app's resources: a module of its own, as they extend the backend's modules;
 * - `virtual:tiny/validate`, who may see which pages: a module of its own, as it imports the backend's;
 * - `virtual:tiny/migrations`, the app's migrations;
 * - `virtual:tiny/emails`, the app's emails;
 * - `virtual:tiny/markdown`, the components markdown can use;
 * - `virtual:tiny/dashboard`, the admin's dashboard;
 * - `virtual:tiny/server`, the app's server-only module;
 * - `virtual:tiny/client`, the app's browser-only module;
 * - `virtual:tiny/logging`, what the server logs.
 */
import { backendModule } from './backend.js';
import { dashboardModule } from './dashboard.js';
import { clientModule } from './client.js';
import type { Consumer, VirtualModule } from './define.js';
import { emailsModule } from './emails.js';
import { eventsModule } from './events.js';
import { loggingModule } from './logging.js';
import { markdownModule } from './markdown.js';
import { migrationsModule } from './migrations.js';
import { resourcesModule } from './resources.js';
import { rolesModule } from './roles.js';
import { serverModule } from './server.js';
import { thumbnailsModule } from './thumbnails.js';
import { validateModule } from './validate.js';
import type { ResolvedOptions } from '../options.js';

const modules = [
  backendModule,
  thumbnailsModule,
  rolesModule,
  eventsModule,
  resourcesModule,
  validateModule,
  migrationsModule,
  emailsModule,
  markdownModule,
  dashboardModule,
  serverModule,
  clientModule,
  loggingModule,
];

/** The first module's answer that isn't `undefined`. */
const first = <T>(fn: (module: VirtualModule) => T | undefined) => {
  for (const module of modules) {
    const value = fn(module);
    if (value !== undefined) {
      return value;
    }
  }
  return undefined;
};

/** The id of one of the virtual modules, if `id` imports one. */
export const resolveVirtualModule = (id: string) => {
  return first((module) => module.resolve(id));
};

/** The code of one of the virtual modules, if `id` is one, for where it's loaded. */
export const loadVirtualModule = (id: string, options: ResolvedOptions, consumer: Consumer) => {
  return first((module) => module.load(id, options, consumer));
};
