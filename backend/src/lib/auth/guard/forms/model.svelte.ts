import { withDataFields } from '#lib/fields/index.svelte.js';
import { requiredEmail, requiredPassword } from '#lib/fields/models/validator.svelte.js';
import type { InputAutocomplete } from '#lib/input.svelte';
import { signUp, useCurrentUser, type Credentials } from '../../utils.svelte';

/** A sign-in or sign-up form's email and password, and what it does with them. */
export const useForm = (opts: {
  error: string;
  autocomplete: { email: InputAutocomplete; password: InputAutocomplete };
  perform: (credentials: Credentials) => Promise<boolean>;
}) => {
  const model = withDataFields({ data: { email: '', password: '' } }).define(({ string }) => ({
    email: string('email', {
      validator: requiredEmail,
      autofocus: true,
      autocomplete: opts.autocomplete.email,
    }),
    password: string('password', {
      validator: requiredPassword,
      type: 'password',
      autocomplete: opts.autocomplete.password,
    }),
  }));

  let isError = $state(false);

  const perform = async () => {
    if (!model.touch()) {
      return;
    }
    isError = false;
    // What was typed in, not `data`: the fields keep their own values
    const { email, password } = model.serialized.all;
    if (!(await opts.perform({ email, password }))) {
      isError = true;
    }
  };

  return {
    get fields() {
      return model.record;
    },
    get error() {
      return isError ? opts.error : undefined;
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
    autocomplete: {
      email: 'email',
      password: 'new-password',
    },
  });
};
