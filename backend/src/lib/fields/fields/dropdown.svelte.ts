import type { OptionsInput } from '#lib/utils/options.js';
import type { ItemData } from '#lib/dropdown/basic/items.svelte';
import type { StringKey } from '#lib/utils/utils.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Dropdown from './-dropdown.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

/** Edits a string as one of `items`. `T`: the value's type, such as a union of what it may be. */
export class DropdownField<T extends string, I extends ItemData> extends ValueField<
  T,
  T,
  DropdownFieldDefinition<T, I>
> {
  readonly items = $derived(this.definition.items);
  private readonly identifier = $derived(this.definition.identifier);
  readonly selected = $derived.by(() => {
    const value = this.value;
    const identifier = this.identifier;
    return this.items.find((item) => item[identifier] === value);
  });
  readonly onSelect = (model: I | undefined) => {
    if (model) {
      this.update(model[this.identifier] as T);
    } else {
      // The blank item
      this.update('' as T);
    }
  };
  protected readonly _serialized = $derived(this.value);
  protected editor = Dropdown<ItemData>;
}

const createDropdownField = <T extends string, I extends ItemData>(
  opts: OptionsInput<FieldOptions<DropdownFieldDefinition<T, I>>>,
) => {
  return new DropdownField(opts);
};

export type DropdownFieldDefinitionOptions<T extends string, I extends ItemData> = ValueFieldDefinitionOptions<
  T,
  DropdownField<T, I>
> & {
  items: I[];
  /** The items' key that has what's stored: a `T`. */
  identifier: StringKey<I, T>;
};

export class DropdownFieldDefinition<T extends string, I extends ItemData> extends ValueFieldDefinition<
  T,
  DropdownFieldDefinitionOptions<T, I>
> {
  readonly items = $derived(this.opts.items);
  readonly identifier = $derived(this.opts.identifier);

  field(opts: CreateFieldOptions): DropdownField<T, I> {
    return createDropdownField<T, I>({
      definition: this,
      ...opts,
    });
  }
}

export const createDropdownFieldDefinition = <T extends string, I extends ItemData>(
  opts: OptionsInput<DropdownFieldDefinitionOptions<T, I>>,
) => {
  return new DropdownFieldDefinition(opts);
};
