// The tiny app in the working directory: loading it through its own Vite config, and its database.
import { log } from '@clack/prompts';
import {
  openDatabase,
  readEnvironment,
  readSettings,
  rollbackDatabase,
  type DatabaseService,
  type Migration,
  type Settings,
} from '@ampatspell/tiny-server';
import path from 'node:path';
import type { ViteDevServer } from 'vite';
import { dependsOn, hasAppFile, readPackage } from './files.js';
import { BUILD_DIR, DATA_DIR, PACKAGE_FILE, SRC_DIR, VITE_CONFIG_FILES } from './paths.js';
import { run } from './utils.js';

/** The package a tiny app depends on, whose bin `tiny` is. */
const TINY_PACKAGE = '@ampatspell/tiny';

/**
 * Throws unless `root` is a tiny app's folder: one whose `package.json` depends on `@ampatspell/tiny`. Checked before
 * any command runs, so that none writes into a folder that isn't an app's, such as a parent's.
 */
export const assertApp = (root: string) => {
  const reason = run(() => {
    if (!hasAppFile(root, PACKAGE_FILE)) {
      return `it has no ${PACKAGE_FILE}`;
    }
    if (!dependsOn(readPackage(root), TINY_PACKAGE)) {
      return `its ${PACKAGE_FILE} doesn't depend on ${TINY_PACKAGE}`;
    }
  });
  if (reason !== undefined) {
    throw new Error(`${root} isn't a tiny app's folder: ${reason}. Run tiny in the app's folder.`);
  }
};

/**
 * Whether the app at `root` is a production build: its `build` and `.tiny`, without the source (`src` and a Vite
 * config) the other commands load the app from, as in the Docker image.
 */
export const isBuild = (root: string) => {
  const isSource = hasAppFile(root, SRC_DIR) && VITE_CONFIG_FILES.some((file) => hasAppFile(root, file));
  return !isSource && hasAppFile(root, BUILD_DIR);
};

/** The database directory of the app at `root`; the same as `createTiny()` in `@ampatspell/tiny/server` uses. */
export const databaseDirectory = (root: string) => {
  return path.resolve(root, DATA_DIR);
};

/** The settings of the app at `root`, as the app reads them: from the environment, and in dev from its `.env` too. */
export const appSettings = (root: string) => {
  return readSettings(readEnvironment(root, { dotenv: !isBuild(root) }));
};

/** The bucket in `settings`. Throws, saying what to set, if there's none. */
export const requireS3 = ({ s3 }: Settings) => {
  if (!s3) {
    const variables = 'S3_ENDPOINT, S3_BUCKET, S3_PREFIX, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY';
    throw new Error(`No bucket to use: set ${variables} in the environment, or in dev in .env`);
  }
  return s3;
};

/**
 * Loads the app in the working directory through its own Vite config (nothing listens),
 * checking that it is a tiny app: one that uses the `tiny()` plugin from `@ampatspell/tiny/vite`.
 */
export const withApp = async <T>(fn: (vite: ViteDevServer) => Promise<T>): Promise<T> => {
  // Imported here, not above: a production build has no Vite, and its commands don't load the app
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
    // No Vite DevTools (and no Svelte DevTools from `tiny()`): nothing is served
    devtools: false,
  });
  try {
    if (!vite.config.plugins.some((plugin) => plugin.name === 'tiny')) {
      const reason = run(() => {
        const { root, configFile } = vite.config;
        if (!configFile) {
          return 'no vite.config found';
        }
        return `${path.relative(root, configFile)} doesn't use \`tiny()\` from @ampatspell/tiny/vite`;
      });
      throw new Error(`${vite.config.root} is not a tiny app: ${reason}`);
    }
    return await fn(vite);
  } finally {
    await vite.close();
  }
};

/**
 * The options to open the app's database (`.tiny`) with: its directory, its migrations, how many backups to keep and the
 * CLI's log.
 */
const databaseOptions = async (vite: ViteDevServer) => {
  // The app's migrations are bundled by `@ampatspell/tiny/vite` (`virtual:tiny/migrations`)
  const { migrations } = (await vite.ssrLoadModule('virtual:tiny/migrations')) as {
    migrations: Record<string, Migration>;
  };
  const { root } = vite.config;
  const { keepMigrations } = appSettings(root);
  return { directory: databaseDirectory(root), migrations, keepBackups: keepMigrations, log: log.step };
};

/** Opens the app's database (`.tiny`) with its migrations, and runs those pending. */
export const openAppDatabase = async (vite: ViteDevServer): Promise<DatabaseService> => {
  return openDatabase(await databaseOptions(vite));
};

/**
 * Undoes the app's latest migration, once `confirm`, given its name, resolves. Resolves to its name; `undefined` if
 * there's none to undo.
 */
export const rollbackAppDatabase = async (vite: ViteDevServer, confirm: (name: string) => Promise<void>) => {
  return rollbackDatabase({ ...(await databaseOptions(vite)), confirm });
};
