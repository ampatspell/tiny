import { isHttpError } from '@sveltejs/kit';
import { report } from '#lib/_report.js';
import type { Any } from '#lib/utils/utils.js';
import type { ArrayFieldItem } from '../fields/array.svelte.ts';
import type { Field } from './field.svelte.ts';
import type { Fields } from './fields.svelte.ts';

/** What an error that isn't meant for whoever edits shows as. */
const UNKNOWN = 'Something went wrong';

/** Whether `body` is what SvelteKit sends for an error the server didn't expect. */
const isUnexpected = ({ status, message }: App.Error) => {
  return status === 500 && message === 'Internal Error';
};

/**
 * The text to show for `error`: an `error()`'s `reason`, else its `message`, or a general one for any other error.
 *
 * @internal
 */
export const messageFor = (error: unknown) => {
  if (!isHttpError(error)) {
    return UNKNOWN;
  }
  const { body } = error;
  if (body.reason) {
    return body.reason;
  }
  if (isUnexpected(body)) {
    return UNKNOWN;
  }
  // Blank from a proxy that answers in the app's place
  return body.message || UNKNOWN;
};

/**
 * Reports `error`, as `message`, unless it's an `error()`: that's on purpose, and the server has reported one it didn't
 * expect.
 *
 * @internal
 */
export const reportUnexpected = (message: string, error: unknown) => {
  if (!isHttpError(error)) {
    report({ message, error });
  }
};

/** A field an error is about: its key in `define`, or the `Field` itself, such as one in an array's item. */
export type RejectedField<K extends string = string> = Field | K;

/**
 * What an error says to whoever edits: of a `field`, or an array's `item` as a whole, with the error's own text unless
 * there's a `message`, or of the whole form. A `field` or an `item` that's `undefined` or not in the form makes it the
 * form's.
 */
export type Rejection<K extends string = string> =
  | { field: RejectedField<K> | undefined; message?: string }
  | { item: ArrayFieldItem<Any, Any> | undefined; message?: string }
  | { message: string };

/** Turns what was thrown into what it says of the form and its fields; `undefined` to leave it as it is. */
export type ToRejections<K extends string = string> = (error: unknown) => Rejection<K> | Rejection<K>[] | undefined;

/** An editor's `knownErrors`, `E` being the editor: which of its fields an error is about, by key or the `Field`. */
export type KnownErrors<E extends { fields: Fields<Any, Any> }> = ToRejections<keyof E['fields']['record'] & string>;

/**
 * An error turned into what it says of the form and its fields, by `withErrors`, for `attempt` to show.
 *
 * @internal
 */
export class FieldsError extends Error {
  /** What it says of the form and its fields. */
  readonly rejections: Rejection[];

  constructor(rejections: Rejection[], cause: unknown) {
    super('[tiny] The fields were rejected', { cause });
    this.name = 'FieldsError';
    this.rejections = rejections;
  }
}
