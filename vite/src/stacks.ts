import MagicString from 'magic-string';

/** SvelteKit's module that gives errors to `handleError`, on the server. */
const ERRORS_FILE = '/@sveltejs/kit/src/runtime/server/errors.js';

/** Where it trims an error's stack before that, and those of its causes: to the app's own code, without packages'. */
const TRIM = 'fix_stack_trace(e);';

/**
 * SvelteKit's `errors.js`, keeping the stack of an error thrown with none of the app's code in it, such as in one of the
 * backend's remote functions: SvelteKit would leave only its message, for `handleError` to log and report. Anything else
 * is left alone, as is that file if a release of SvelteKit changes how it trims them.
 */
export const keepPackageStacks = (code: string, id: string) => {
  // Without the `?v=…` Vite gives it in dev
  const file = id.replaceAll('\\', '/').replace(/\?.*$/, '');
  const index = file.endsWith(ERRORS_FILE) ? code.indexOf(TRIM) : -1;
  if (index === -1) {
    return undefined;
  }
  const source = new MagicString(code);
  source.appendLeft(index, 'const { stack } = e; ');
  // Whether a line that's left says where: `at Object.keys (<anonymous>)` doesn't
  source.appendRight(
    index + TRIM.length,
    " if (!/^ {4}at .+:\\d+:\\d+/m.test(e.stack)) { Reflect.set(e, 'stack', stack); }",
  );
  return { code: source.toString(), map: source.generateMap({ hires: true, source: id }) };
};
