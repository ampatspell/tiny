import { clone } from '#lib/utils/clone.js';
import { equals } from '#lib/utils/equals.js';
import { options, type OptionsInput } from '#lib/utils/options.svelte.js';
import type { Any } from '#lib/utils/utils.js';
import type { Component } from 'svelte';
import type { FieldDefinition } from './field-definition.svelte.ts';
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

export type FieldOptions<FD extends FieldDefinition> = {
  definition: FD;
  data: Data;
};

export abstract class Field<
  T = unknown,
  FD extends FieldDefinition = FieldDefinition,
  O extends FieldOptions<FD> = FieldOptions<FD>,
> {
  private readonly opts: O;
  private readonly parent = $derived.by(() => this.opts.data);
  readonly data = $derived.by(() => clone(this.parent[this.key] as T));

  readonly definition = $derived.by(() => this.opts.definition);
  readonly context = $derived.by(() => this.definition.context);
  readonly isTouched = $derived(this.context.isTouched);

  readonly key = $derived.by(() => this.definition.key);
  readonly label = $derived.by(() => this.definition.label);
  readonly description = $derived.by(() => this.definition.description);
  readonly isValid = $derived.by(() => !this.error);
  readonly touched = new TouchedField(this);

  abstract readonly isRequired: boolean;
  abstract readonly isDirty: boolean;
  abstract readonly error: string | undefined;
  abstract readonly serialized: { all: unknown; dirty: unknown };
  abstract rollback(): void;

  private _rejection = $state.raw<{ message: string; subject: unknown[] }>();

  /** What a rejection is about, such as the field's value: it's shown only while this is what was rejected. */
  protected abstract readonly subject: unknown[];

  /**
   * Why the last save was rejected, if it was for this field as it is now. Not in `error`, which stays the validator's,
   * or in `isValid`: the same value can be saved again.
   */
  readonly rejection = $derived.by(() => {
    const rejection = this._rejection;
    if (!rejection) {
      return undefined;
    }
    const { subject } = this;
    const rejected = rejection.subject;
    if (subject.length === rejected.length && subject.every((value, index) => equals(value, rejected[index]))) {
      return rejection.message;
    }
    return undefined;
  });

  /** Sets the field's `rejection`, for what it holds now; clears it without a `message`. */
  reject(message: string | undefined) {
    this._rejection = message === undefined ? undefined : { message, subject: this.subject };
  }

  protected readonly fields: Field[] = $derived([this]);
  protected abstract readonly editor: Component<{ field: Any }> | undefined;

  constructor(opts: OptionsInput<O>) {
    this.opts = options(opts);
  }
}
