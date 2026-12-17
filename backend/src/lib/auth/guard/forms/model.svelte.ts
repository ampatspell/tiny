import { withDataFields } from '#lib/fields/index.svelte.js';
import {
  currentPassword,
  requiredEmail,
  requiredPassword,
  type Validator,
} from '#lib/fields/models/validator.svelte.js';
import { ErrorCode, isErrorCode } from '#lib/errors.js';
import type { InputAutocomplete } from '#lib/input.svelte';
import { signUp, useCurrentUser, type Credentials } from '../../utils.svelte';

/** What the server says of why it wouldn't try to sign in or up, if that's what `error` is. */
const refusalOf = (error: unknown) => {
  if (isErrorCode(error, ErrorCode.tooManyAttempts) || isErrorCode(error, ErrorCode.signUpClosed)) {
    return error.body.message;
  }
};

/** A sign-in or sign-up form's email and password, and what it does with them. */
export const useForm = (opts: {
  error: string;
  autocomplete: { email: InputAutocomplete; password: InputAutocomplete };
  password: Validator<string>;
  perform: (credentials: Credentials) => Promise<boolean>;
}) => {
  const model = withDataFields({ data: { email: '', password: '' } }).define(({ string }) => ({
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

  let error = $state<string>();

  const perform = async () => {
    if (!model.touch()) {
      return;
    }
    error = undefined;
    // What was typed in, not `data`: the fields keep their own values
    const { email, password } = model.serialized.all;
    try {
      if (!(await opts.perform({ email, password }))) {
        error = opts.error;
      }
    } catch (err) {
      error = refusalOf(err);
      if (error === undefined) {
        throw err;
      }
    }
  };

  return {
    get fields() {
      return model.record;
    },
    get error() {
      return error;
    },
    perform,
  };
};

export type UseForm = ReturnType<typeof useForm>;

export const useSignIn = () => {
  const account = useCurrentUser();
  return useForm({
    perform: (data) => account.signIn(data),
    error: 'Incorrect email or password.',
    password: currentPassword,
    autocomplete: {
      email: 'email',
      password: 'current-password',
    },
  });
};

export const useSignUp = () => {
  return useForm({
    perform: (data) => signUp(data),
    error: 'Email already taken.',
    password: requiredPassword,
    autocomplete: {
      email: 'email',
      password: 'new-password',
    },
  });
};
