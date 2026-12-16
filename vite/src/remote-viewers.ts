// Who may see a page of the app's, asked of its own `validate.ts`, which the build runs.
import fs from 'node:fs';
import path from 'node:path';
import { runnerImport } from 'vite';
import { EXTENSIONS_DIR } from './constants.js';

/** Who looks at a page: a user with a role, or `undefined` for someone who isn't signed in. */
export type Viewer = string | undefined;

/** The roles every app has. */
const DEFAULT_ROLES = ['visitor', 'admin'];

/** The app's `validate.ts`, as `defineValidate()` makes it. */
type Validate = (options: { url: URL; user: { id: string; email: string; role: string } | undefined }) => string;

/** The default export of the app's `src/tiny/<file>`, run by Vite; `undefined` if it has none. */
const load = async <T>(root: string, file: string) => {
  const target = path.join(root, EXTENSIONS_DIR, file);
  if (!fs.existsSync(target)) {
    return undefined;
  }
  const { module } = await runnerImport<{ default: T }>(target, { root, logLevel: 'silent' });
  return module.default;
};

/**
 * Who may see a page of the app at `root`, by its path, the admin's aside: by its `validate.ts`, or anyone, without
 * one. `undefined` if that can't be told, such as for a `validate.ts` that imports what only runs in the app.
 */
export const createViewers = async (root: string) => {
  try {
    const roles = (await load<{ roles: string[] }>(root, 'roles.ts'))?.roles ?? DEFAULT_ROLES;
    const validate = await load<Validate>(root, 'validate.ts');
    const viewers: Viewer[] = [undefined, ...roles];
    return (pathname: string) => {
      return viewers.filter((role) => {
        const user = role === undefined ? undefined : { id: '', email: '', role };
        return !validate || validate({ url: new URL(pathname, 'http://localhost'), user }) === 'allowed';
      });
    };
  } catch {
    return undefined;
  }
};
