// Throws if imported on the client
import '$app/server';
import { loadMarkdown } from '@ampatspell/tiny/markdown/parse';

/**
 * Parses markdown of the site's own into its tree, in `variant`, `default` without one: throws if it can't, as the build
 * should fail then.
 */
export const parseMarkdown = async (source: string, variant?: Tiny.MarkdownVariant) => {
  const { parse } = await loadMarkdown();
  const { tree, error } = await parse(source, { variant });
  if (!tree) {
    throw new Error(error);
  }
  return tree;
};

/** Splits markdown into its front matter's values, each a line, `title: "…"`, in double quotes, and what's after it. */
export const splitFrontMatter = (source: string) => {
  const match = /^---\n(.*?)\n---\n(.*)$/s.exec(source);
  if (!match) {
    throw new Error('The markdown has no front matter');
  }
  const [, lines, body] = match;
  const values = lines.split('\n').map((line) => {
    const index = line.indexOf(':');
    return [line.slice(0, index), JSON.parse(line.slice(index + 1))];
  });
  return { values: Object.fromEntries(values) as Record<string, unknown>, body };
};
