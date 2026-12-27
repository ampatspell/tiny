import { EXTENSIONS_DIR } from '../constants.js';
import type { ResolvedOptions } from '../options.js';

/**
 * A virtual module: `resolve` gives its resolved id when an import names `id`, `load` the code `code` makes for it when
 * given that resolved id, from the plugin's options and the app's root.
 */
export const defineVirtualModule = (
  id: string,
  code: (options: ResolvedOptions, root: string) => string | Promise<string>,
) => {
  const resolvedId = '\0' + id;

  /** The module's resolved id, if `source` imports it. */
  const resolve = (source: string) => {
    return source === id ? resolvedId : undefined;
  };

  /** The module's code, if `loaded` is its resolved id. Not async itself, to be `undefined` right away if it isn't. */
  const load = (loaded: string, options: ResolvedOptions, root: string) => {
    if (loaded !== resolvedId) {
      return undefined;
    }
    return Promise.resolve(code(options, root)).then((code) => `${code}\n`);
  };

  return { resolvedId, resolve, load };
};

/** A virtual module, made with `defineVirtualModule`. */
export type VirtualModule = ReturnType<typeof defineVirtualModule>;

/** `import.meta.glob` of the app's `src/tiny/<file>`, eager, with `options` of its own: the module, or one export. */
const glob = (file: string, options: string) => {
  const pattern = JSON.stringify(`${EXTENSIONS_DIR}/${file}`);
  return `Object.values(import.meta.glob(${pattern}, { eager: true${options} }))[0]`;
};

/**
 * Code for the default export of the app's `src/tiny/<file>`, or `undefined` when it has no such file. A glob, so an app
 * without the file still builds; `import.meta.glob` inside a virtual module must use root-relative ("/…") patterns.
 */
export const appDefault = (file: string) => {
  return glob(file, ", import: 'default'");
};

/** Code for the app's `src/tiny/<file>` itself, all its exports, or `undefined` when it has no such file: as `appDefault`. */
export const appModule = (file: string) => {
  return glob(file, '');
};
