import path from 'node:path';
import { BACKEND_PACKAGE } from '../constants.js';
import { routesDir, type TinyOptions } from '../options.js';
import { realExists } from '../routes.js';

/** Component the app's root error page renders, when it has none of its own. */
const ERROR_PAGE = `${BACKEND_PACKAGE}/error.svelte`;
/** The backend's style boundary, which the error page is rendered in: it is outside the backend's layout. */
const BOUNDARY = `${BACKEND_PACKAGE}/tiny.svelte`;

/** The app's root `+error.svelte`, whether or not it exists. */
export const rootError = (root: string, options: TinyOptions) => {
  return path.join(routesDir(root, options), '+error.svelte');
};

/** No root error page of the app's own: one that renders the backend's. */
export const rootErrorFile = (root: string, options: TinyOptions): Record<string, string> => {
  const page = rootError(root, options);
  if (realExists(page)) {
    return {};
  }
  return {
    [page]: [
      '<script>',
      `  import Tiny from ${JSON.stringify(BOUNDARY)};`,
      `  import Error from ${JSON.stringify(ERROR_PAGE)};`,
      '</script>',
      '',
      '<Tiny>',
      '  <Error />',
      '</Tiny>',
      '',
    ].join('\n'),
  };
};
