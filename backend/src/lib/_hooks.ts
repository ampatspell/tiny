/**
 * Throws if one of `names`, the hooks the app's `src/tiny/<file>` may export, is neither a function nor `undefined`, such
 * as `export const onError = {}`: the backend calls each, and one that isn't a function would fail only once it is.
 */
export const assertHooks = (file: string, module: object, names: readonly string[]) => {
  for (const name of names) {
    const hook = (module as Record<string, unknown>)[name];
    if (hook !== undefined && typeof hook !== 'function') {
      const actual = hook === null ? 'null' : typeof hook;
      const expected = 'a function, or undefined to have none';
      throw new Error(`[tiny] ${name}, exported from src/tiny/${file}, is ${actual}: it has to be ${expected}`);
    }
  }
};
