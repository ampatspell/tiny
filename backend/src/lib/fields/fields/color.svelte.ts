import type { OptionsInput } from '#lib/utils/options.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Color from './-color.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = string;

export class ColorField extends ValueField<T, T, ColorFieldDefinition> {
  readonly onInput = (next: string) => this.update(next);
  protected readonly _serialized = $derived(this.value);
  protected readonly editor = Color;
}

const createColorField = (opts: OptionsInput<FieldOptions<ColorFieldDefinition>>) => {
  return new ColorField(opts);
};

export type ColorFieldDefinitionOptions = ValueFieldDefinitionOptions<T, ColorField>;

export class ColorFieldDefinition extends ValueFieldDefinition<T, ColorFieldDefinitionOptions> {
  field(opts: CreateFieldOptions): ColorField {
    return createColorField({
      definition: this,
      ...opts,
    });
  }
}

export const createColorFieldDefinition = (opts: OptionsInput<ColorFieldDefinitionOptions>) => {
  return new ColorFieldDefinition(opts);
};
