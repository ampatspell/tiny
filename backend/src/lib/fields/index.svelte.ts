import type { OptionsInput } from '#lib/utils/options.js';
import { createFieldsContext } from './models/context.svelte.ts';
import { createFactory, type FactoryCallback } from './models/factory.svelte.ts';
import { createFieldsFromFactory } from './models/fields.svelte.ts';
import type { Data } from './models/types.svelte.ts';

/** Creates the fields that edit `data`, which can be a `getter()`: those that `cb` defines, each by its key in `data`. */
export const createFields = <D extends Data, R extends Data>(
  { data }: OptionsInput<{ data: D }>,
  cb: FactoryCallback<D, R>,
) => {
  const factory = createFactory({ context: createFieldsContext(), cb });
  return createFieldsFromFactory({ data, factory });
};
