import {
  NotBlankSchema,
  OptionalPermalinkSchema,
  RequiredPasswordSchema,
  RequiredEmailSchema,
  OptionalPasswordSchema,
  CurrentPasswordSchema,
} from '#lib/utils/schema.js';
import { type Any } from '#lib/utils/utils.js';
import * as v from 'valibot';

/** Checks a field's value: its `validator`. */
export type Validator<T> = {
  /** Why `value` isn't valid, or `undefined` if it is. */
  validate: (value: T) => string | boolean | undefined;
  /** Whether its field is marked as required. */
  isRequired: boolean;
};

/** A validator that checks with a valibot schema, and shows the first thing it says is wrong. */
export const valibot = <T>({
  isRequired,
  schema,
}: {
  isRequired: boolean;
  schema: v.BaseSchema<T, Any, Any>;
}): Validator<T> => {
  const validate = (value: T) => {
    const result = v.safeParse(schema, value, { abortEarly: true, abortPipeEarly: true });
    if (!result.success) {
      const issues = v.flatten<typeof schema>(result.issues);
      const issue = issues.root?.[0];
      return issue ?? 'Is not valid';
    }
    return undefined;
  };
  return {
    validate,
    isRequired,
  };
};

/** Any text but a blank one, or one with whitespace around it. */
export const notBlank = valibot({ isRequired: true, schema: NotBlankSchema });
/** Only `a-z`, `0-9` and `-`, or blank. */
export const optionalPermalink = valibot({ isRequired: false, schema: OptionalPermalinkSchema });
/** An email. */
export const requiredEmail = valibot({ isRequired: true, schema: RequiredEmailSchema });
/** A password to sign in with: any that isn't blank, where `requiredPassword` is for a new one. */
export const currentPassword = valibot({ isRequired: true, schema: CurrentPasswordSchema });
/** A new password, one the server takes. */
export const requiredPassword = valibot({ isRequired: true, schema: RequiredPasswordSchema });
/** A new password, or blank to leave it as it is. */
export const optionalPassword = valibot({ isRequired: false, schema: v.optional(OptionalPasswordSchema) });
