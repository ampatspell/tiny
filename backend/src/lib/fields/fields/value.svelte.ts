import { equals } from '#lib/utils/equals.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.js';
import type { Any } from '#lib/utils/utils.js';
import { FieldDefinition, type FieldDefinitionOptions } from '../models/field-definition.svelte.ts';
import { Field } from '../models/field.svelte.ts';
import type { Validator } from '../models/validator.svelte.ts';

type SerializedValueFieldOptions<V> = { isDirty: boolean; value: V };

class SerializedValueField<V = unknown> {
  private readonly opts: SerializedValueFieldOptions<V>;
  constructor(opts: OptionsInput<SerializedValueFieldOptions<V>>) {
    this.opts = options(opts);
  }

  readonly all = $derived.by(() => {
    return this.opts.value;
  });

  readonly dirty = $derived.by(() => {
    const { opts } = this;
    if (opts.isDirty) {
      return opts.value;
    }
  });
}

const createSerializedValueField = <V>(opts: OptionsInput<SerializedValueFieldOptions<V>>) => {
  return new SerializedValueField(opts);
};

export type FieldUpdatePair<T, F extends ValueField<T, Any, Any>> = { field: F; before: T; after: T };

export abstract class ValueField<
  T = unknown,
  S = unknown,
  D extends ValueFieldDefinition<T, Any> = ValueFieldDefinition<T>,
> extends Field<T, D> {
  private _value = $derived(this.data);
  readonly value = $derived(this._value);
  readonly isDirty = $derived(!equals(this.data, this.value));
  protected readonly subject = $derived([this.value]);
  readonly validator = $derived(this.definition.validator);
  readonly isRequired = $derived.by(() => this.validator?.isRequired ?? false);
  readonly serialized = createSerializedValueField({
    isDirty: getter(() => this.isDirty),
    value: getter(() => this._serialized),
  });

  readonly error = $derived.by(() => {
    const fn = this.validator?.validate;
    if (fn) {
      const res = fn(this.value);
      if (typeof res === 'string' && res === '') {
        throw new Error(`Don't use blank string as an validation result. It is ambiguous`);
      }
      if (typeof res === 'boolean') {
        if (!res) {
          return 'Not valid';
        } else {
          return undefined;
        }
      }
      return res;
    }
    return undefined;
  });

  readonly update = (after: T) => {
    const before = this.value;
    if (!equals(before, after)) {
      const pair = { field: this, before, after };
      this.definition.willUpdate(pair);
      this._value = after;
      this.definition.didUpdate(pair);
    }
  };

  readonly rollback = () => {
    this.update(this.data);
  };

  protected abstract readonly _serialized: S;
}

/** A value, or a field that edits one: what a component that only shows it may be given. */
export type MaybeValueField<T> = T | ValueField<T, Any, Any>;

/** The value itself: a field's, as it's edited, or the one that was given. */
export const valueFrom = <T>(value: MaybeValueField<T>): T => {
  return value instanceof ValueField ? value.value : value;
};

export type ValueFieldDefinitionOptions<T, F extends ValueField<T, Any, Any> = Any> = FieldDefinitionOptions & {
  willUpdate?: (pair: FieldUpdatePair<T, F>) => void;
  didUpdate?: (pair: FieldUpdatePair<T, F>) => void;
  validator?: Validator<T>;
};

export abstract class ValueFieldDefinition<
  T = unknown,
  O extends ValueFieldDefinitionOptions<T> = ValueFieldDefinitionOptions<T>,
> extends FieldDefinition<O> {
  readonly validator = $derived(this.opts.validator);

  willUpdate(pair: FieldUpdatePair<T, Any>) {
    this.opts.willUpdate?.(pair);
  }

  didUpdate(pair: FieldUpdatePair<T, Any>) {
    this.opts.didUpdate?.(pair);
  }
}
