export const BACKEND_PACKAGE = '@tiny/backend';
/** The backend's server-side core; loaded from node_modules, never bundled (native better-sqlite3). */
export const SERVER_PACKAGE = '@tiny/server';
/** Route the backend is mounted at. */
export const BACKEND_ROUTE = '/_admin';
/** Root-relative directory with app-provided extensions (`resources.ts` → the backend's resources). */
export const EXTENSIONS_DIR = '/src/tiny';
/** The backend's subpath import for its own lib (`imports` in its package.json). */
export const LIB_PREFIX = '#lib/';
