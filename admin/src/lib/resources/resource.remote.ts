import { findResource } from '#lib/resources/registry.js';
import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as v from 'valibot';

/**
 * The resource named in a URL, or 404, also when it is not of `kind`: its name and kind. The rest of it
 * (icon, loaders, editor, …) stays on the client; its data comes from the app's own remote queries, its `load`.
 */
export const getResource = query(
  v.object({ name: v.string(), kind: v.optional(v.picklist(['list', 'single'])) }),
  async ({ name, kind }) => {
    const resource = findResource(name);
    if (!resource || (kind && resource.kind !== kind)) {
      error(404, 'Not found');
    }
    return { name: resource.name, kind: resource.kind };
  },
);
