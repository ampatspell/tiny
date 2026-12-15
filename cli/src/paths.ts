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
/** The app's email components, and their `layout.svelte`. */
export const EMAILS_DIR = `${TINY_DIR}/emails`;
/** The app's config, `defineTiny()`: its roles, events, thumbnails, who may see which pages, emails and `onError`. */
export const CONFIG_FILE = `${TINY_DIR}/config.ts`;

/** The app's source, which a production build doesn't have. */
export const SRC_DIR = 'src';
/** adapter-node's build of the app, which a production build serves. */
export const BUILD_DIR = 'build';
/** The Vite configs an app's source may have, by Vite's names for them. */
export const VITE_CONFIG_FILES = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map(
  (extension) => `vite.config.${extension}`,
);

export const PACKAGE_FILE = 'package.json';
export const GITIGNORE_FILE = '.gitignore';
/** The app's Compose file, which the `docker` scaffold copies. */
export const COMPOSE_FILE = 'docker-compose.yml';
