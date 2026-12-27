/**
 * The plugin's virtual modules, each in `modules/`:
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
 * - `virtual:tiny/errors`, what the app reports caught errors with, on the server and in the browser;
 * - `virtual:tiny/logging`, what the server logs;
 * - `virtual:tiny/theme`, which of light and dark the admin has, and its code's themes, `virtual:tiny/theme.css`, its colors,
 *   and `virtual:tiny/theme/light` and `/dark`, a theme of the app's own.
 */
import { dashboardModule } from './dashboard.js';
import type { VirtualModule } from './define.js';
import { errorsModule } from './errors.js';
import { emailsModule } from './emails.js';
import { eventsModule } from './events.js';
import { loggingModule } from './logging.js';
import { markdownModule } from './markdown.js';
import { migrationsModule } from './migrations.js';
import { resourcesModule } from './resources.js';
import { rolesModule } from './roles.js';
import { serverModule } from './server.js';
import { ownThemeModules, themeCssModule, themeModule } from './theme.js';
import { thumbnailsModule } from './thumbnails.js';
import { validateModule } from './validate.js';
import type { ResolvedOptions } from '../options.js';

const modules = [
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
  errorsModule,
  loggingModule,
  themeModule,
  themeCssModule,
  ...ownThemeModules,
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

/** The code of one of the virtual modules, if `id` is one. */
export const loadVirtualModule = (id: string, options: ResolvedOptions, root: string) => {
  return first((module) => module.load(id, options, root));
};
