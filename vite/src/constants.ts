export const BACKEND_PACKAGE = '@ampatspell/tiny-backend';
/** The backend's server-side core; loaded from node_modules, never bundled (native better-sqlite3). */
export const SERVER_PACKAGE = '@ampatspell/tiny-server';
/** The backend's route directories, mirrored at the same paths in the app: its admin UI, and what anyone can load (files). */
export const BACKEND_ROUTES = ['_admin', '_public'] as const;
/** Root-relative directory with app-provided extensions (`resources.ts` → the backend's resources). */
export const EXTENSIONS_DIR = '/src/tiny';
/** The backend's subpath import for its own lib (`imports` in its package.json). */
export const LIB_PREFIX = '#lib/';
