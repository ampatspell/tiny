import { prerender } from '$app/server';
import * as v from 'valibot';
import { parseMarkdown, splitFrontMatter } from '#lib/server/markdown.js';
import source from './index.md?raw';

const schema = v.object({ title: v.string(), description: v.string() });

/**
 * The landing page, from `index.md`: its title and description, for the page's head, and its tree, for
 * `markdown/tree.svelte`. Public. Parsed as the site is built.
 */
export const getLanding = prerender(async () => {
  const { values, body } = splitFrontMatter(source);
  const { title, description } = v.parse(schema, values);
  return { title, description, tree: await parseMarkdown(body, 'landing') };
});
