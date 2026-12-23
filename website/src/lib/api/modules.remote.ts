import { prerender } from '$app/server';
import * as v from 'valibot';
import { checkModules, loadModule } from '#lib/server/api.js';
import { names } from './modules.js';

/** A module's page, for `markdown/tree.svelte`, and its headings. Public. Read from its types as the site is built. */
export const getModule = prerender(v.picklist(names), loadModule, {
  inputs: async () => {
    await checkModules();
    return names;
  },
});
