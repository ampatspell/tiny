// The tiny app in the working directory: loading it through its own Vite config, and its database.
import { log } from '@clack/prompts';
import { openDatabase, type DatabaseService, type Migration } from '@ampatspell/tiny-server';
import path from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { DATA_DIR } from './paths.js';

/** The app's database directory; the same as `createTiny()` in `@ampatspell/tiny-backend/server` uses. */
export function databaseDirectory(vite: ViteDevServer) {
  return path.resolve(vite.config.root, DATA_DIR);
}

/**
 * Loads the app in the working directory through its own Vite config (nothing listens),
 * checking that it is a tiny app: one that uses the `tiny()` plugin from `@ampatspell/tiny-vite`.
 */
export async function withApp<T>(fn: (vite: ViteDevServer) => Promise<T>): Promise<T> {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
    // No Vite DevTools (and no Svelte DevTools from `tiny()`): nothing is served
    devtools: false,
  });
  try {
    if (!vite.config.plugins.some((plugin) => plugin.name === 'tiny')) {
      throw new Error(
        `${vite.config.root} is not a tiny app: ` +
          (vite.config.configFile
            ? `${path.relative(vite.config.root, vite.config.configFile)} doesn't use \`tiny()\` from @ampatspell/tiny-vite`
            : 'no vite.config found'),
      );
    }
    return await fn(vite);
  } finally {
    await vite.close();
  }
}

/** Opens the app's database (`.tiny`) with its migrations, and runs those pending. */
export async function openAppDatabase(vite: ViteDevServer): Promise<DatabaseService> {
  // The app's migrations are bundled by `@ampatspell/tiny-vite` (`virtual:tiny/server`)
  const { migrations } = (await vite.ssrLoadModule('virtual:tiny/server')) as {
    migrations: Record<string, Migration>;
  };
  return openDatabase({ directory: databaseDirectory(vite), migrations, log: log.step });
}
