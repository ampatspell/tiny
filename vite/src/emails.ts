import path from 'node:path';
import MagicString from 'magic-string';
import type { HotUpdateOptions } from 'vite';
import { EMAILS_DIR, EMAILS_EVENT, EXTENSIONS_DIR } from './constants.js';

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

/**
 * A component of the app's emails, loaded in the browser: an empty one. `config.ts` imports them, and the browser loads
 * it too, but only the server renders emails. Anything else is left alone.
 */
export const emptyEmailFile = (id: string, root: string) => {
  if (!isEmailFile(id, root)) {
    return undefined;
  }
  return '<!-- An email: rendered on the server only -->';
};

/** Whether `file` is the app's `config.ts`, which defines its emails, or a file in `src/tiny/emails`. */
const isEmailsFile = (file: string, root: string) => {
  const definitions = path.join(root, EXTENSIONS_DIR, 'config.ts');
  return file === definitions || file.startsWith(path.join(root, EMAILS_DIR) + path.sep);
};

/**
 * Tells the browser the app's emails changed, once the server has dropped their old modules: they are only loaded on
 * the server, so Vite's own update never reaches the browser, which would keep the queries rendered from them.
 */
export const notifyEmailsChanged = ({ file, server }: HotUpdateOptions, root: string) => {
  if (isEmailsFile(file, root)) {
    server.environments.client.hot.send({ type: 'custom', event: EMAILS_EVENT });
  }
};
