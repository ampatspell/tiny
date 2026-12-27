import type { Busy } from '#lib/busy.svelte.js';
import { createId } from '#lib/utils/id.js';
import type { AnyResourceList } from '../../define';

/** An editor for a new item of `list`'s resource, from the list's `defaults`: the "Add new" button's and floater's. */
export const createEditor = (list: AnyResourceList, busy: Busy) => {
  const { resource, defaults } = list;
  if (!defaults) {
    throw new Error(`[tiny] Resource '${resource.name}' has no defaults: its items can't be added`);
  }
  return new resource.edit.model({
    resource,
    data: {
      ...defaults,
      id: createId(),
    },
    isNew: true,
    busy,
  });
};
