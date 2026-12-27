import { equals } from '#lib/utils/equals.js';
import { OptionsModel } from '#lib/utils/options.svelte.js';

/** What a save can be rejected for: a field, or an item of an array field's. */
export abstract class Rejectable<O extends object = object> extends OptionsModel<O> {
  private _rejection = $state.raw<{ message: string; subject: unknown[] }>();

  /** What a rejection is about, such as the field's value: it's shown only while this is what was rejected. */
  protected abstract readonly subject: unknown[];

  /** What in it a save can be rejected for: itself, and, in an array, its items and their fields. */
  protected readonly rejectables: Rejectable[] = $derived([this]);

  /**
   * Why the last save was rejected, if it was for this as it is now. Not in a field's `error`, which stays the
   * validator's, or in `isValid`: the same value can be saved again.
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

  /** Sets its `rejection`, for what it holds now; clears it without a `message`. */
  reject(message: string | undefined) {
    this._rejection = message === undefined ? undefined : { message, subject: this.subject };
  }
}

/** All that a save can be rejected for in `owners`, themselves included. */
export const rejectablesIn = (owners: Rejectable[]) => {
  return owners.flatMap((owner) => owner['rejectables']);
};
