import path from 'node:path';
import MagicString from 'magic-string';
import { EMAILS_DIR } from './constants.js';

const OPTIONS = /<svelte:options\b/;

/** Whether `id` is a component of the app's emails, in `src/tiny/emails`. */
const isEmailFile = (id: string, root: string) => {
  return !id.includes('?') && id.endsWith('.svelte') && id.startsWith(path.join(root, EMAILS_DIR) + path.sep);
};

/**
 * A component of the app's emails, compiled with `css="injected"`: the server's `render()` then gives its styles in
 * `head`, for `renderEmail` to inline. Anything else is left alone.
 */
export const injectEmailCss = (code: string, id: string, root: string) => {
  if (!isEmailFile(id, root)) {
    return undefined;
  }
  const source = new MagicString(code);
  const options = OPTIONS.exec(code);
  if (options) {
    source.appendLeft(options.index + options[0].length, ' css="injected"');
  } else {
    source.prepend('<svelte:options css="injected" />\n');
  }
  return { code: source.toString(), map: source.generateMap({ hires: true, source: id }) };
};
