import type { Busy } from '#lib/busy.svelte.js';
import type { ListResource } from '../../define';

/** An editor for a new item of `resource`, from its `edit.defaults`: the "Add new" button's and floater's. */
export const createEditor = (resource: ListResource, busy: Busy) => {
  const defaults = resource.edit.defaults;
  if (!defaults) {
    throw new Error(`[tiny] Resource '${resource.name}' has no edit.defaults: its items can't be added`);
  }
  return new resource.edit.editor({
    resource,
    data: {
      ...defaults,
      id: undefined,
    },
    busy,
  });
};
