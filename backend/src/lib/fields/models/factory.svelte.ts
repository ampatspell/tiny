import type { ItemData } from '#lib/dropdown/basic/items.svelte';
import { OptionsModel } from '#lib/utils/models.js';
import { getter, type OptionsInput } from '#lib/utils/options.js';
import type { ArrayKey, BooleanKey, FileKey, NumberKey, OptionalId, StringKey } from '#lib/utils/utils.js';
import { createArrayFieldDefinition, type ArrayFieldDefinitionOptions, type Entry } from '../fields/array.svelte.ts';
import { createBooleanFieldDefinition, type BooleanFieldDefinitionOptions } from '../fields/boolean.svelte.ts';
import { createColorFieldDefinition, type ColorFieldDefinitionOptions } from '../fields/color.svelte.ts';
import { createDateFieldDefinition, type DateFieldDefinitionOptions } from '../fields/date.svelte.ts';
import { createDropdownFieldDefinition, type DropdownFieldDefinitionOptions } from '../fields/dropdown.svelte.ts';
import { createFileFieldDefinition, type FileFieldDefinitionOptions } from '../fields/file.svelte.ts';
import { createNumberFieldDefinition, type NumberFieldDefinitionOptions } from '../fields/number.svelte.ts';
import { createStringFieldDefinition, type StringFieldDefinitionOptions } from '../fields/string.svelte.ts';
import type { FieldsContext } from './context.svelte.ts';
import type { Data } from './types.svelte.ts';
import { notBlank } from './validator.svelte.ts';

export type FactoryCallback<D extends Data, R extends Data> = (factory: Omit<Factory<D>, 'context' | 'record'>) => R;

type FactoryOptions<D extends Data = Data, R extends Data = Data> = {
  context: FieldsContext;
  cb: FactoryCallback<D, R>;
};

// Distributes over a union of options, such as a string field's, which `Omit` would narrow to the keys all share
type Opts<O> = O extends unknown ? OptionsInput<Omit<O, 'context' | 'key'>> : never;

export class Factory<D extends Data = Data, R extends Data = Data> extends OptionsModel<FactoryOptions<D, R>> {
  readonly context = $derived.by(() => this.opts.context);

  readonly record = $derived.by(() => this.opts.cb(this));

  private get base() {
    return {
      context: getter(() => this.context),
    };
  }

  readonly string = <K extends StringKey<D>>(key: K, opts?: Opts<StringFieldDefinitionOptions>) => {
    return createStringFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly color = <K extends StringKey<D>>(key: K, opts?: Opts<ColorFieldDefinitionOptions>) => {
    return createColorFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly date = <K extends StringKey<D>>(key: K, opts?: Opts<DateFieldDefinitionOptions>) => {
    return createDateFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly number = <K extends NumberKey<D>>(key: K, opts?: Opts<NumberFieldDefinitionOptions>) => {
    return createNumberFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly boolean = <K extends BooleanKey<D>>(key: K, opts?: Opts<BooleanFieldDefinitionOptions>) => {
    return createBooleanFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly file = <K extends FileKey<D>>(key: K, opts: Opts<FileFieldDefinitionOptions>) => {
    return createFileFieldDefinition({ key, ...this.base, ...opts });
  };

  readonly dropdown = <K extends StringKey<D>, I extends ItemData>(
    key: K,
    opts: Opts<DropdownFieldDefinitionOptions<D[K] & string, I>>,
  ) => {
    return createDropdownFieldDefinition<D[K] & string, I>({ key, ...this.base, validator: notBlank, ...opts });
  };

  readonly array = <K extends ArrayKey<D, Entry>, N extends OptionalId<InferArrayFieldType<D[K]>>, NR extends Data>(
    key: K,
    cb: FactoryCallback<N, NR>,
    opts?: Opts<Omit<ArrayFieldDefinitionOptions<N, NR>, 'cb'>>,
  ) => {
    return createArrayFieldDefinition({ key, ...this.base, cb, ...opts });
  };
}

export const createFactory = <D extends Data, R extends Data>(opts: OptionsInput<FactoryOptions<D, R>>) => {
  return new Factory(opts);
};

type InferArrayFieldType<T> = T extends (infer E)[] ? (E extends Entry ? E : never) : never;
