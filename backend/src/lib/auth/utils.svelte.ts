import { getBroadcastChannel } from '#lib/events/broadcast.svelte.js';
import { type Busy } from '#lib/busy.svelte.js';
import { OptionsModel } from '#lib/utils/models.js';
import { type OptionsInput } from '#lib/utils/options.js';
import { createContext } from 'svelte';
import {
  signIn as signInCommand,
  signOut as signOutCommand,
  signUp as signUpCommand,
  type CurrentUser,
} from './auth.remote';

/** An email and password, to sign in or up with. */
export type Credentials = { email: string; password: string };

/**
 * Signs in, and tells the app's other tabs. Rejects with `ErrorCode.invalidCredentials` if the email or password is not
 * valid, and with `ErrorCode.tooManyAttempts` if it was tried too often.
 */
export const signIn = async (credentials: Credentials) => {
  await signInCommand(credentials);
  getBroadcastChannel().notifyTokenDidChange();
};

/**
 * Signs up, as a `visitor` (an `admin` if they are the first), and tells the app's other tabs. Rejects with
 * `ErrorCode.emailTaken` if the email is used, `ErrorCode.signUpClosed` if the app has it closed, and
 * `ErrorCode.tooManyAttempts` if it was tried too often.
 */
export const signUp = async (credentials: Credentials) => {
  await signUpCommand(credentials);
  getBroadcastChannel().notifyTokenDidChange();
};

/** Signs out, and tells the app's other tabs. */
export const signOut = async () => {
  await signOutCommand();
  getBroadcastChannel().notifyTokenDidChange();
};

/**
 * What an `Account` is made from.
 *
 * @internal
 */
export type AccountOptions = {
  /** Who is signed in: `await getCurrentUser()`, which only a component can await. */
  current: CurrentUser;
  /** The busy context that `signIn` and `signOut` keep busy. */
  busy: Busy;
};

/** The signed-in user, and signing in and out. Created by `hello.svelte`, with `setCurrentUser()`. */
export class Account extends OptionsModel<AccountOptions> {
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  readonly current = $derived(this.opts.current.user);

  /** The busy context the guard sits in, or its own. */
  private readonly busy = $derived(this.opts.busy);

  /** Whether `signIn` or `signOut`, or anything else on the busy context, is running. */
  readonly isBusy = $derived(this.busy.isBusy);

  /** Signs in, and tells the app's other tabs. Rejects as `signIn()` does. */
  readonly signIn = (credentials: Credentials) => {
    return this.busy.with(() => signIn(credentials));
  };

  /** Signs out, and tells the app's other tabs. */
  readonly signOut = () => {
    return this.busy.with(() => signOut());
  };
}

const createAccount = (opts: OptionsInput<AccountOptions>) => {
  return new Account(opts);
};

const [get, set] = createContext<Account>();

/** The signed-in user, and signing in and out, for a component inside the guard. */
export const useCurrentUser = () => {
  return get();
};

/**
 * Sets the account for those inside the guard, from `getCurrentUser()`'s tracked result.
 *
 * @internal
 */
export const setCurrentUser = (opts: OptionsInput<AccountOptions>) => {
  return set(createAccount(opts));
};
