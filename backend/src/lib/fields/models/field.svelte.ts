import { clone } from '#lib/utils/clone.js';
import { equals } from '#lib/utils/equals.js';
import type { Any } from '#lib/utils/utils.js';
import type { Component } from 'svelte';
import type { FieldDefinition } from './field-definition.svelte.ts';
import { Rejectable } from './rejectable.svelte.ts';
import type { Data } from './types.svelte.ts';

class TouchedField {
  private readonly isTouched = $derived.by(() => this.field.isTouched);

  constructor(private readonly field: Field) {}

  /** The error to show: the validator's once touched, else the one its last save was rejected with. */
  readonly error = $derived.by(() => {
    const { error, rejection } = this.field;
    if (this.isTouched && error) {
      return error;
    }
    return rejection;
  });
}

const createTouchedField = (field: Field) => {
  return new TouchedField(field);
};

export type FieldOptions<FD extends FieldDefinition> = {
  definition: FD;
  data: Data;
};

export abstract class Field<T = unknown, FD extends FieldDefinition = FieldDefinition> extends Rejectable<
  FieldOptions<FD>
> {
  private readonly parent = $derived.by(() => this.opts.data);

  private saved: { value: T; data: T } | undefined;

  /**
   * Its value as saved: the same object while it's the same value. A refresh gives lists and files as new objects, and
   * one that differs drops the edits.
   */
  readonly data = $derived.by(() => {
    const value = this.parent[this.key] as T;
    if (!this.saved || !equals(this.saved.value, value)) {
      this.saved = { value, data: clone(value) };
    }
    return this.saved.data;
  });

  readonly definition = $derived.by(() => this.opts.definition);
  readonly context = $derived.by(() => this.definition.context);
  readonly isTouched = $derived(this.context.isTouched);

  readonly key = $derived.by(() => this.definition.key);
  readonly label = $derived.by(() => this.definition.label);
  readonly description = $derived.by(() => this.definition.description);
  readonly isValid = $derived.by(() => !this.error);
  readonly touched = createTouchedField(this);
  /** Whether it shows an error. */
  readonly hasError = $derived.by(() => !!this.touched.error);

  abstract readonly isRequired: boolean;
  abstract readonly isDirty: boolean;
  abstract readonly error: string | undefined;
  abstract readonly serialized: { all: unknown; dirty: unknown };
  abstract rollback(): void;

  /** The fields in it: itself, and, in an array, its items' too. */
  protected readonly fields: Field[] = $derived([this]);

  /** Called as `attempt` starts, before what it runs reads the field's changes. Returns what to call once it's done. */
  protected hold() {
    return () => {};
  }

  protected abstract readonly editor: Component<{ field: Any }> | undefined;
}

/** All of the fields in `owners`, themselves included. */
export const fieldsIn = (owners: Field[]) => {
  return owners.flatMap((owner) => owner['fields']);
};
