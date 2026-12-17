import { passwordLength } from '@ampatspell/tiny-server/password-length';
import * as v from 'valibot';

export const NotBlankSchema = v.pipe(
  v.string(),
  v.nonEmpty('Should not be blank'),
  v.check((value) => value === value.trim(), 'Should not have whitespace'),
);
export const EmptyStringSchema = v.pipe(v.string(), v.empty());
export const PermalinkSchema = v.pipe(v.string(), NotBlankSchema, v.regex(/^[a-z0-9-]+$/));
export const OptionalPermalinkSchema = v.union([EmptyStringSchema, PermalinkSchema], 'Should be just a-z, 0-9, -');
export const RequiredEmailSchema = v.pipe(NotBlankSchema, v.email('Should be an email'));
/** A new password, as long as the server takes. */
export const PasswordSchema = v.pipe(
  v.string(),
  v.minLength(passwordLength.min, `Should be min ${passwordLength.min} chars`),
  v.maxLength(passwordLength.max, 'Way too long'),
);
/** A password to sign in with: any, as it may have been set when others were taken. */
export const CurrentPasswordSchema = v.pipe(v.string(), v.nonEmpty('Should not be blank'));
export const OptionalPasswordSchema = v.union([PasswordSchema, EmptyStringSchema], (issue) => issue.issues![0].message);
export const RequiredPasswordSchema = v.pipe(NotBlankSchema, PasswordSchema);
