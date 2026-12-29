export const BACKEND_PACKAGE = '@ampatspell/tiny';
/** The backend's server-side core; loaded from node_modules, never bundled (native better-sqlite3). */
export const SERVER_PACKAGE = '@ampatspell/tiny-server';
/** The backend's route directories, mirrored at the same paths in the app: its admin UI, and what anyone can load (files). */
export const BACKEND_ROUTES = ['_admin', '_public'] as const;
/** Root-relative directory with app-provided extensions (`resources.ts` → the backend's resources). */
export const EXTENSIONS_DIR = '/src/tiny';
/** Root-relative directory with the app's emails, a Svelte component each: `welcome.svelte`. */
export const EMAILS_DIR = `${EXTENSIONS_DIR}/emails`;
/** Root-relative path of the app's server-only module, `server.ts`: what server code shares, such as clients with secrets. */
export const SERVER_FILE = `${EXTENSIONS_DIR}/server.ts`;
/** The HMR event sent to the browser when the app's emails change: they are only loaded on the server. */
export const EMAILS_EVENT = 'tiny:emails';
/** The backend's subpath import for its own lib (`imports` in its package.json). */
export const LIB_PREFIX = '#lib/';
/**
 * Bare imports the backend's browser code makes. The backend itself is excluded from
 * pre-bundling, so Vite never crawls into it and would serve these (and their nested
 * CommonJS deps) unbundled. Keep in sync with the backend's client-side imports.
 */
export const BACKEND_CLIENT_DEPS = [
  '@ampatspell/tiny-server/errors',
  '@ampatspell/tiny-server/id',
  '@ampatspell/tiny-server/users/validation',
  '@dnd-kit/dom',
  '@dnd-kit/dom/sortable',
  '@dnd-kit/helpers',
  '@floating-ui/dom',
  'cookie',
  'dedent',
  'mdast-util-from-markdown',
  'mdast-util-gfm-strikethrough',
  'mdast-util-gfm-table',
  'mdast-util-mdx-jsx',
  'mdast-util-to-hast',
  'micromark-extension-gfm-strikethrough',
  'micromark-extension-gfm-table',
  'micromark-extension-mdx-jsx',
  'prettier/plugins/markdown',
  'prettier/standalone',
  'shiki/core',
  'shiki/engine/javascript',
  'shiki/langs',
  'shiki/themes',
  'slug',
  'text-sentence-case',
  'valibot',
] as const;
