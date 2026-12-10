export const ADMIN_PACKAGE = '@tiny/admin';
/** The admin's server-side core; loaded from node_modules, never bundled (native better-sqlite3). */
export const SERVER_PACKAGE = '@tiny/server';
/** Route the admin is mounted at. */
export const ADMIN_ROUTE = '/_admin';
/** Component the app's root layout is wrapped in. */
export const LAYOUT_WRAPPER = `${ADMIN_PACKAGE}/hello.svelte`;
/** Module with the admin's server-side setup (`createTiny`). */
export const SERVER_MODULE = `${ADMIN_PACKAGE}/server`;
/** Root-relative server hooks entry, without extension (SvelteKit's `files.hooks.server`). */
export const SERVER_HOOKS = 'src/hooks.server';
/** Extensions SvelteKit looks for on the hooks entry (`moduleExtensions`). */
export const HOOKS_EXTENSIONS = ['.ts', '.js'];
/** Root-relative directory with app-provided extensions (`resources.ts` → the admin's resources). */
export const EXTENSIONS_DIR = '/src/tiny';
/** The admin's subpath import for its own lib (`imports` in its package.json). */
export const LIB_PREFIX = '#lib/';
