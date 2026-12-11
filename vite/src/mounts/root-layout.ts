import path from 'node:path';
import { BACKEND_PACKAGE } from '../constants.js';
import { routesDir, type TinyOptions } from '../options.js';
import { isVirtualFile, realExists } from '../routes.js';
import { wrapLayout } from '../layout.js';

/** Component the app's root layout is wrapped in. */
export const LAYOUT_WRAPPER = `${BACKEND_PACKAGE}/hello.svelte`;

/** The app's root `+layout.svelte`, whether or not it exists. */
export const rootLayout = (root: string, options: TinyOptions) => {
  return path.join(routesDir(root, options), '+layout.svelte');
};

/** No root layout of the app's own: one that renders its children in the wrapper. */
export const rootLayoutFile = (root: string, options: TinyOptions): Record<string, string> => {
  const layout = rootLayout(root, options);
  if (realExists(layout)) {
    return {};
  }
  return {
    [layout]: [
      '<script>',
      `  import Wrapper from ${JSON.stringify(LAYOUT_WRAPPER)};`,
      '  let { children } = $props();',
      '</script>',
      '',
      '<Wrapper>',
      '  {@render children()}',
      '</Wrapper>',
      '',
    ].join('\n'),
  };
};

/** The app's own root layout, wrapped in the wrapper; anything else is left alone. */
export const wrapRootLayout = (code: string, id: string, root: string, options: TinyOptions) => {
  // The virtual layout (no root layout of the app's own) is already wrapped.
  if (!options.backend || id.includes('?') || id !== rootLayout(root, options) || isVirtualFile(id)) {
    return undefined;
  }
  return wrapLayout(code, id, LAYOUT_WRAPPER);
};
