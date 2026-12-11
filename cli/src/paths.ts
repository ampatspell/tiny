// Where tiny's files are in an app, relative to its root.

/** The app's data: its database and files (`createTiny()`'s), kept out of git. */
export const DATA_DIR = '.tiny';

/** What the app defines for tiny. */
export const TINY_DIR = 'src/tiny';
/** The app's migrations, which `@ampatspell/tiny/vite` bundles. */
export const MIGRATIONS_DIR = `${TINY_DIR}/migrations`;
/** The app's tables' types, which `tiny types` writes. */
export const DATABASE_FILE = `${TINY_DIR}/database.ts`;
/** What the admin edits. */
export const RESOURCES_FILE = `${TINY_DIR}/resources.ts`;
/** The thumbnails made of each image uploaded. */
export const THUMBNAILS_FILE = `${TINY_DIR}/thumbnails.ts`;

export const PACKAGE_FILE = 'package.json';
export const GITIGNORE_FILE = '.gitignore';
/** The app's Compose file, which the `docker` scaffold copies. */
export const COMPOSE_FILE = 'docker-compose.yml';
