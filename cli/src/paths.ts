// Where tiny's files are in an app, relative to its root.

/** The app's data: its database and files (`getTiny()`'s), kept out of git. */
export const DATA_DIR = '.tiny';

/** What the app defines for tiny. */
export const TINY_DIR = 'src/tiny';
/** The app's migrations, which `@ampatspell/tiny/vite` bundles. */
export const MIGRATIONS_DIR = `${TINY_DIR}/migrations`;
/** The app's tables' types, which `tiny types` writes. */
export const DATABASE_FILE = `${TINY_DIR}/database.ts`;
/** What the admin edits. */
export const RESOURCES_FILE = `${TINY_DIR}/resources.ts`;
/** The app's emails, by name: `defineEmails()`. */
export const EMAILS_FILE = `${TINY_DIR}/emails.ts`;
/** The app's email components, and their `layout.svelte`. */
export const EMAILS_DIR = `${TINY_DIR}/emails`;
/** The app's background jobs, by name: `defineJobs()`. */
export const JOBS_FILE = `${TINY_DIR}/jobs.ts`;
/** What the app's server code shares, and the hooks the backend calls. */
export const SERVER_FILE = `${TINY_DIR}/server.ts`;
/** The thumbnails made of each image uploaded. */
export const THUMBNAILS_FILE = `${TINY_DIR}/thumbnails.ts`;

/** The app's source, which a production build doesn't have. */
export const SRC_DIR = 'src';
/** adapter-node's build of the app, which a production build serves. */
export const BUILD_DIR = 'build';
/** The app's environment variables in dev, and for its `docker-compose.yml`: kept out of git. */
export const DOTENV_FILE = '.env';
/** The app's environment variables, as SvelteKit reads them. */
export const ENV_FILE = `${SRC_DIR}/env.ts`;
/** The Vite configs an app's source may have, by Vite's names for them. */
export const VITE_CONFIG_FILES = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map(
  (extension) => `vite.config.${extension}`,
);

export const PACKAGE_FILE = 'package.json';
export const GITIGNORE_FILE = '.gitignore';
/** What coding agents read about the app. */
export const AGENTS_FILE = 'AGENTS.md';
/** What Claude Code reads instead: in the app's root, or where `sv create` puts it. */
export const CLAUDE_FILES = ['CLAUDE.md', '.claude/CLAUDE.md'] as const;
