import path from 'node:path';
import { SERVER_FILE } from './constants.js';
import { SERVER_MODULE } from './modules/server.js';

/**
 * Whether `id`, a module being loaded, is the app's `src/tiny/server.ts` or `virtual:tiny/server`, which exports it: for
 * server code only, as it may hold secrets.
 */
export const isServerOnly = (id: string, root: string) => {
  const [file] = id.split('?');
  return file === path.join(root, SERVER_FILE) || file === '\0' + SERVER_MODULE;
};

/** Why the browser can't load the app's `src/tiny/server.ts`. */
export const SERVER_ONLY_MESSAGE =
  `[tiny] ${SERVER_FILE.slice(1)} is for server code only: import it, or \`getServer()\` from ` +
  '`@ampatspell/tiny/server`, in a remote function, `hooks.server.ts` or a `+server.ts`, never in code the browser loads';
