import path from 'node:path';
import dedent from 'dedent';
import { BACKEND_PACKAGE } from '../constants.js';
import { realExists } from '../routes.js';

/** Root-relative hooks entries, without extension: SvelteKit's `files.hooks.server` and `files.hooks.client`. */
const HOOKS = { server: 'src/hooks.server', client: 'src/hooks.client' } as const;
/** Extensions SvelteKit looks for on a hooks entry (`moduleExtensions`). */
const HOOKS_EXTENSIONS = ['.ts', '.js'];

/** Which hooks: the server's or the browser's. */
type Side = keyof typeof HOOKS;

/** The app's `side` hooks entry, absolute and without extension, whether or not it exists. */
export const hooksEntry = (root: string, side: Side) => {
  return path.resolve(root, HOOKS[side]);
};

/** `code` as the app's `side` hooks, if it has none of its own. */
const hooksFile = (root: string, side: Side, code: string): Record<string, string> => {
  const entry = hooksEntry(root, side);
  // SvelteKit accepts `hooks.server.ts` or a `hooks.server/index.ts` directory (any extension)
  const candidates = HOOKS_EXTENSIONS.flatMap((ext) => [entry + ext, path.join(entry, 'index' + ext)]);
  if (candidates.some(realExists)) {
    return {};
  }
  return { [entry + '.ts']: code };
};

/** No server hooks of the app's own: ones that set up the backend's server side. */
export const serverHooksFile = (root: string) => {
  return hooksFile(
    root,
    'server',
    dedent`
      import { createTiny } from ${JSON.stringify(`${BACKEND_PACKAGE}/server`)};

      const tiny = await createTiny();

      export const handle = tiny.handle;
      export const handleError = tiny.handleError;
    `,
  );
};

/** No client hooks of the app's own: ones that report the browser's errors to the app's `onError`, from `config.ts`. */
export const clientHooksFile = (root: string) => {
  return hooksFile(
    root,
    'client',
    dedent`
      export { handleError } from ${JSON.stringify(`${BACKEND_PACKAGE}/client`)};
    `,
  );
};
