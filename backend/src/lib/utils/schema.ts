import { validateEmail, validatePassword } from '@ampatspell/tiny-server/users/validation';
import * as v from 'valibot';

/** A string that isn't blank, with no whitespace around it: as `notBlank` checks a field. */
export const NotBlankSchema = v.pipe(
  v.string(),
  v.nonEmpty('Should not be blank'),
  v.check((value) => value === value.trim(), 'Should not have whitespace'),
);
/** @internal */
export const EmptyStringSchema = v.pipe(v.string(), v.empty());
/** A new item's id, which the browser makes: only as `createId` makes them, as it's stored. */
export const IdSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9]{20}$/, 'Not an id'));
/** A permalink: only `a-z`, `0-9` and `-`, and not blank. */
export const PermalinkSchema = v.pipe(v.string(), NotBlankSchema, v.regex(/^[a-z0-9-]+$/));
/** A permalink or a blank string: as `optionalPermalink` checks a field. */
export const OptionalPermalinkSchema = v.union([EmptyStringSchema, PermalinkSchema], 'Should be just a-z, 0-9, -');
/** A user's email: one the server takes, the whitespace around it trimmed. */
export const EmailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (value) => validateEmail(value) === undefined,
    (issue) => validateEmail(issue.input)!,
  ),
);
/** @internal */
export const RequiredEmailSchema = v.pipe(NotBlankSchema, EmailSchema);
/** A new password: one the server takes. */
export const PasswordSchema = v.pipe(
  v.string(),
  v.check(
    (value) => validatePassword(value) === undefined,
    (issue) => validatePassword(issue.input)!,
  ),
);
/**
 * A password to sign in with: any, as it may have been set when others were taken.
 *
 * @internal
 */
export const CurrentPasswordSchema = v.pipe(v.string(), v.nonEmpty('Should not be blank'));
/** A new password, or a blank string to leave it as it is: as `optionalPassword` checks a field. */
export const OptionalPasswordSchema = v.union([PasswordSchema, EmptyStringSchema], (issue) => issue.issues![0].message);
/** @internal */
export const RequiredPasswordSchema = v.pipe(v.string(), v.nonEmpty('Should not be blank'), PasswordSchema);
