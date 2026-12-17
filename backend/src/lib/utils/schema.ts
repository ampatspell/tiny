import { validateEmail, validatePassword } from '@ampatspell/tiny-server/users/validation';
import * as v from 'valibot';

export const NotBlankSchema = v.pipe(
  v.string(),
  v.nonEmpty('Should not be blank'),
  v.check((value) => value === value.trim(), 'Should not have whitespace'),
);
export const EmptyStringSchema = v.pipe(v.string(), v.empty());
export const PermalinkSchema = v.pipe(v.string(), NotBlankSchema, v.regex(/^[a-z0-9-]+$/));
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
export const RequiredEmailSchema = v.pipe(NotBlankSchema, EmailSchema);
/** A new password: one the server takes. */
export const PasswordSchema = v.pipe(
  v.string(),
  v.check(
    (value) => validatePassword(value) === undefined,
    (issue) => validatePassword(issue.input)!,
  ),
);
/** A password to sign in with: any, as it may have been set when others were taken. */
export const CurrentPasswordSchema = v.pipe(v.string(), v.nonEmpty('Should not be blank'));
export const OptionalPasswordSchema = v.union([PasswordSchema, EmptyStringSchema], (issue) => issue.issues![0].message);
export const RequiredPasswordSchema = v.pipe(v.string(), v.nonEmpty('Should not be blank'), PasswordSchema);
