import path from 'node:path';
import MagicString from 'magic-string';
import { preprocess, type PreprocessorGroup } from 'svelte/compiler';
import { preprocessCSS, type ResolvedConfig } from 'vite';
import { EMAILS_DIR } from './constants.js';

const OPTIONS = /<svelte:options\b/;

/** Compiles the component with its styles injected: `render()` gives them in `head`, for an email's to be inlined. */
const injectCss = ({ content, filename }: { content: string; filename?: string }) => {
  const code = new MagicString(content);
  const options = OPTIONS.exec(content);
  if (options) {
    code.appendLeft(options.index + options[0].length, ' css="injected"');
  } else {
    code.prepend('<svelte:options css="injected" />\n');
  }
  return { code: code.toString(), map: code.generateMap({ hires: true, source: filename }) };
};

/**
 * The email's component, preprocessed before vite-plugin-svelte compiles it: its styles are injected (`css="injected"`)
 * and its `<style lang="scss">` compiled with Vite's CSS pipeline here, as injected styles skip that pipeline.
 */
const preprocessors = (config: ResolvedConfig): PreprocessorGroup => {
  return {
    name: 'tiny:emails',
    markup: injectCss,
    style: async ({ content, attributes, filename }) => {
      const lang = typeof attributes.lang === 'string' ? attributes.lang : 'css';
      const css = await preprocessCSS(content, `${filename}.${lang}`, config);
      const rest = Object.fromEntries(Object.entries(attributes).filter(([key]) => key !== 'lang'));
      return { code: css.code, map: css.map ?? undefined, dependencies: [...(css.deps ?? [])], attributes: rest };
    },
  };
};

/** Whether `id` is a component of the app's emails, in `src/tiny/emails`. */
const isEmailFile = (id: string, root: string) => {
  return !id.includes('?') && id.endsWith('.svelte') && id.startsWith(path.join(root, EMAILS_DIR) + path.sep);
};

/**
 * A component of the app's emails, preprocessed (`preprocessors`), with the files its styles use to watch; anything
 * else is left alone.
 */
export const transformEmail = async (code: string, id: string, root: string, config: ResolvedConfig) => {
  if (!isEmailFile(id, root)) {
    return undefined;
  }
  const processed = await preprocess(code, preprocessors(config), { filename: id });
  // Svelte's map is an object, which Vite takes as JSON
  const map = typeof processed.map === 'string' ? processed.map : JSON.stringify(processed.map);
  return { code: processed.code, map, dependencies: processed.dependencies ?? [] };
};
