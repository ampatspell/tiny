// Throws if imported on the client
import '$app/server';
import { loadMarkdown } from '@ampatspell/tiny/markdown/parse';

/** Parses markdown of the site's own into its tree: throws if it can't, as the build should fail then. */
export const parseMarkdown = async (source: string) => {
  const { parse } = await loadMarkdown();
  const { tree, error } = await parse(source);
  if (!tree) {
    throw new Error(error);
  }
  return tree;
};
