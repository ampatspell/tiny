import type { OptionsInput } from '#lib/utils/options.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import Number from './-number.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

const isValid = (number: number) => {
  return !isNaN(number) && number !== Infinity;
};

const integerToString = (number: number | undefined) => {
  if (typeof number === 'number' && isValid(number)) {
    return String(number);
  }
  return undefined;
};

const stringToInteger = (string: string) => {
  const number = parseInt(string);
  if (isValid(number)) {
    return number;
  }
  return undefined;
};

type T = number;

export class NumberField extends ValueField<T, T, NumberFieldDefinition> {
  readonly fallback = $derived(this.definition.fallback);
  readonly string = $derived(integerToString(this.value) ?? String(this.fallback));

  readonly onInput = (next: string) => {
    const value = stringToInteger(next);
    if (value !== undefined) {
      this.update(value);
    }
  };

  readonly onBlur = (next: string) => {
    const value = stringToInteger(next) ?? this.fallback;
    this.update(value);
  };

  protected readonly _serialized = $derived(this.value);
  protected readonly editor = Number;
}

const createNumberField = (opts: OptionsInput<FieldOptions<NumberFieldDefinition>>) => {
  return new NumberField(opts);
};

export type NumberFieldDefinitionOptions = ValueFieldDefinitionOptions<T, NumberField> & {
  fallback?: T;
};

export class NumberFieldDefinition extends ValueFieldDefinition<T, NumberFieldDefinitionOptions> {
  readonly fallback = $derived(this.opts.fallback ?? 0);

  field(opts: CreateFieldOptions): NumberField {
    return createNumberField({
      definition: this,
      ...opts,
    });
  }
}

export const createNumberFieldDefinition = (opts: OptionsInput<NumberFieldDefinitionOptions>) => {
  return new NumberFieldDefinition(opts);
};
