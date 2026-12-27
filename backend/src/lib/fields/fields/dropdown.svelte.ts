import type { OptionsInput } from '#lib/utils/options.js';
import type { ItemData } from '#lib/dropdown/basic/items.svelte';
import type { StringKey } from '#lib/utils/utils.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Dropdown from './-dropdown.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = string;

export class DropdownField<I extends ItemData> extends ValueField<T, T, DropdownFieldDefinition<I>> {
  readonly items = $derived(this.definition.items);
  private readonly identifier = $derived(this.definition.identifier);
  readonly selected = $derived.by(() => {
    const value = this.value;
    const identifier = this.identifier;
    return this.items.find((item) => item[identifier] === value);
  });
  readonly onSelect = (model: I | undefined) => {
    if (model) {
      const value = model[this.identifier] as string;
      this.update(value);
    } else {
      // The blank item
      this.update('');
    }
  };
  protected readonly _serialized = $derived(this.value);
  protected editor = Dropdown<ItemData>;
}

const createDropdownField = <I extends ItemData>(opts: OptionsInput<FieldOptions<DropdownFieldDefinition<I>>>) => {
  return new DropdownField(opts);
};

export type DropdownFieldDefinitionOptions<I extends ItemData> = ValueFieldDefinitionOptions<T, DropdownField<I>> & {
  items: I[];
  identifier: StringKey<I>;
};

export class DropdownFieldDefinition<I extends ItemData> extends ValueFieldDefinition<
  T,
  DropdownFieldDefinitionOptions<I>
> {
  readonly items = $derived(this.opts.items);
  readonly identifier = $derived(this.opts.identifier);

  field(opts: CreateFieldOptions): DropdownField<I> {
    return createDropdownField<I>({
      definition: this,
      ...opts,
    });
  }
}

export const createDropdownFieldDefinition = <I extends ItemData>(
  opts: OptionsInput<DropdownFieldDefinitionOptions<I>>,
) => {
  return new DropdownFieldDefinition(opts);
};
