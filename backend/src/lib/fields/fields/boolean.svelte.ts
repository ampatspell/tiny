import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Boolean from './-boolean.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = boolean;

export class BooleanField extends ValueField<T, T, BooleanFieldDefinition> {
  readonly onInput = (next: boolean) => this.update(next);
  protected readonly _serialized = $derived(this.value);
  protected readonly editor = Boolean;
}

export type BooleanFieldDefinitionOptions = ValueFieldDefinitionOptions<T, BooleanField>;

export class BooleanFieldDefinition extends ValueFieldDefinition<T, BooleanField, BooleanFieldDefinitionOptions> {
  field(opts: CreateFieldOptions): BooleanField {
    return new BooleanField({
      definition: this,
      ...opts,
    });
  }
}
