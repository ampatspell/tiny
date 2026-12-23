import { prerender } from '$app/server';
import * as v from 'valibot';
import { checkDocs, loadDoc } from '#lib/server/docs.js';
import { names } from './docs.js';

/** A doc's tree, for `markdown/tree.svelte`, and its headings. Public. Parsed as the site is built, which checks them. */
export const getDoc = prerender(
  v.picklist(names),
  async (name) => {
    const { tree, headings } = await loadDoc(name);
    return { tree, headings };
  },
  {
    inputs: async () => {
      await checkDocs();
      return names;
    },
  },
);
