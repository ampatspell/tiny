import { createFields } from '#lib/fields/index.svelte.js';
import {
  currentPassword,
  requiredEmail,
  requiredPassword,
  type Validator,
} from '#lib/fields/models/validator.svelte.js';
import { ErrorCode, isErrorCode } from '#lib/errors.js';
import type { InputAutocomplete } from '#lib/input.svelte';
import { signUp, useCurrentUser, type Credentials } from '../../utils.svelte';

/** A sign-in or sign-up form's email and password, and what it does with them. */
export const createCredentialsForm = (opts: {
  autocomplete: { email: InputAutocomplete; password: InputAutocomplete };
  password: Validator<string>;
  perform: (credentials: Credentials) => Promise<void>;
}) => {
  const fields = createFields({ data: { email: '', password: '' } }, ({ string }) => ({
    email: string('email', {
      validator: requiredEmail,
      autofocus: true,
      autocomplete: opts.autocomplete.email,
    }),
    password: string('password', {
      validator: opts.password,
      type: 'password',
      autocomplete: opts.autocomplete.password,
    }),
  }));

  const perform = async () => {
    if (!fields.touch()) {
      return;
    }
    // What was typed in, not `data`: the fields keep their own values
    const { email, password } = fields.serialized.all;
    await fields.attempt(async () => {
      await fields.withErrors(
        () => opts.perform({ email, password }),
        (error) => {
          if (isErrorCode(error, ErrorCode.emailTaken)) {
            return { field: 'email' };
          }
        },
      );
    });
  };

  return { fields, perform };
};

export type CredentialsForm = ReturnType<typeof createCredentialsForm>;

export const useSignIn = () => {
  const account = useCurrentUser();
  return createCredentialsForm({
    perform: (data) => account.signIn(data),
    password: currentPassword,
    autocomplete: {
      email: 'email',
      password: 'current-password',
    },
  });
};

export const createSignUp = () => {
  return createCredentialsForm({
    perform: (data) => signUp(data),
    password: requiredPassword,
    autocomplete: {
      email: 'email',
      password: 'new-password',
    },
  });
};
