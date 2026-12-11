import path from 'node:path';
import { BACKEND_PACKAGE } from '../constants.js';
import { realExists } from '../routes.js';

/** Module with the backend's server-side setup (`createTiny`). */
const SERVER_MODULE = `${BACKEND_PACKAGE}/server`;
/** Root-relative server hooks entry, without extension (SvelteKit's `files.hooks.server`). */
const SERVER_HOOKS = 'src/hooks.server';
/** Extensions SvelteKit looks for on the hooks entry (`moduleExtensions`). */
const HOOKS_EXTENSIONS = ['.ts', '.js'];

/** The app's server hooks entry, absolute and without extension, whether or not it exists. */
export const serverHooks = (root: string) => {
  return path.resolve(root, SERVER_HOOKS);
};

/** No server hooks of the app's own: ones that set up the backend's server side. */
export const serverHooksFile = (root: string): Record<string, string> => {
  const entry = serverHooks(root);
  // SvelteKit accepts `hooks.server.ts` or a `hooks.server/index.ts` directory (any extension)
  const candidates = HOOKS_EXTENSIONS.flatMap((ext) => [entry + ext, path.join(entry, 'index' + ext)]);
  if (candidates.some(realExists)) {
    return {};
  }
  return {
    [entry + '.ts']: [
      `import { createTiny } from ${JSON.stringify(SERVER_MODULE)};`,
      '',
      'const tiny = await createTiny();',
      '',
      'export const handle = tiny.handle;',
      'export const handleError = tiny.handleError;',
      '',
    ].join('\n'),
  };
};
