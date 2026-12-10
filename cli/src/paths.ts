// Where tiny's files are in an app, relative to its root.

/** The app's data: its database and files (`createTiny()`'s), kept out of git. */
export const DATA_DIR = '.tiny';

/** What the app defines for tiny. */
export const TINY_DIR = 'src/tiny';
/** The app's migrations, which `@tiny/vite` bundles. */
export const MIGRATIONS_DIR = `${TINY_DIR}/migrations`;
/** The app's tables' types, which `tiny types` writes. */
export const DATABASE_FILE = `${TINY_DIR}/database.ts`;
/** What the admin edits. */
export const RESOURCES_FILE = `${TINY_DIR}/resources.ts`;
/** The thumbnails made of each image uploaded. */
export const THUMBNAILS_FILE = `${TINY_DIR}/thumbnails.ts`;
/** Users' roles besides the default ones. */
export const ROLES_FILE = `${TINY_DIR}/roles.ts`;
/** Who may see which pages. */
export const VALIDATE_FILE = `${TINY_DIR}/validate.ts`;
/** Registers the files above with the backend. */
export const REGISTER_FILE = `${TINY_DIR}/tiny.d.ts`;

export const PACKAGE_FILE = 'package.json';
export const GITIGNORE_FILE = '.gitignore';
export const README_FILE = 'README.md';
