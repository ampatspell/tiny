import type { OptionsInput } from '#lib/utils/options.svelte.js';
import { FieldsContext } from './models/context.svelte.ts';
import { Factory, type FactoryCallback } from './models/factory.svelte.ts';
import { Fields } from './models/fields.svelte.ts';
import type { Data } from './models/types.svelte.ts';

/** Creates the fields that edit `data`, which can be a `getter()`: those that `cb` defines, each by its key in `data`. */
export const createFields = <D extends Data, R extends Data>(
  { data }: OptionsInput<{ data: D }>,
  cb: FactoryCallback<D, R>,
) => {
  const factory = new Factory({ context: new FieldsContext(), cb });
  return new Fields({ data, factory });
};
