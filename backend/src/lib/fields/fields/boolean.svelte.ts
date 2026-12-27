import type { OptionsInput } from '#lib/utils/options.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Boolean from './-boolean.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = boolean;

export class BooleanField extends ValueField<T, T, BooleanFieldDefinition> {
  readonly onInput = (next: boolean) => this.update(next);
  protected readonly _serialized = $derived(this.value);
  protected readonly editor = Boolean;
}

const createBooleanField = (opts: OptionsInput<FieldOptions<BooleanFieldDefinition>>) => {
  return new BooleanField(opts);
};

export type BooleanFieldDefinitionOptions = ValueFieldDefinitionOptions<T, BooleanField>;

export class BooleanFieldDefinition extends ValueFieldDefinition<T, BooleanFieldDefinitionOptions> {
  field(opts: CreateFieldOptions): BooleanField {
    return createBooleanField({
      definition: this,
      ...opts,
    });
  }
}

export const createBooleanFieldDefinition = (opts: OptionsInput<BooleanFieldDefinitionOptions>) => {
  return new BooleanFieldDefinition(opts);
};
