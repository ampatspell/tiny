import { useBroadcastChannel } from '#lib/events/broadcast.svelte.js';
import { type Busy } from '#lib/busy.svelte.js';
import { Model, type OptionsInput } from '#lib/utils/options.svelte.js';
import { createContext } from 'svelte';
import {
  signIn as signInCommand,
  signOut as signOutCommand,
  signUp as signUpCommand,
  type CurrentUser,
} from './auth.remote';
import { ErrorCode, isErrorCode } from '#lib/errors.js';

/** An email and password, to sign in or up with. */
export type Credentials = { email: string; password: string };

/** Runs `cb`, a command that signs in: `false` if it rejected with `code`, else `true`, telling the other tabs. */
const signingIn = async (code: ErrorCode, cb: () => Promise<unknown>) => {
  try {
    await cb();
  } catch (error) {
    if (isErrorCode(error, code)) {
      return false;
    }
    throw error;
  }
  useBroadcastChannel().notifyTokenDidChange();
  return true;
};

/** Signs in, and tells the app's other tabs: `false` if the email or password is not valid. */
export const signIn = async (credentials: Credentials) => {
  return signingIn(ErrorCode.invalidCredentials, () => signInCommand(credentials));
};

/** Signs up, as a `visitor` (an `admin` if they are the first), and tells the app's other tabs: `false` if the email is used. */
export const signUp = async (credentials: Credentials) => {
  return signingIn(ErrorCode.emailTaken, () => signUpCommand(credentials));
};

/** Signs out, and tells the app's other tabs. */
export const signOut = async () => {
  await signOutCommand();
  useBroadcastChannel().notifyTokenDidChange();
};

/** What an `Account` is made from. */
export type AccountOptions = {
  /** Who is signed in: `await getCurrentUser()`, which only a component can await. */
  current: CurrentUser;
  /** The busy context that `signIn` and `signOut` keep busy. */
  busy: Busy;
};

/** The signed-in user, and signing in and out. Created by `hello.svelte`, with `setCurrentUser()`. */
export class Account extends Model<AccountOptions> {
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  readonly current = $derived(this.opts.current.user);

  /** Whether the token was made with another role than the user's now. */
  readonly isRoleChanged = $derived(this.opts.current.isRoleChanged);

  /** The busy context the guard sits in, or its own. */
  private readonly busy = $derived(this.opts.busy);

  /** Whether `signIn` or `signOut`, or anything else on the busy context, is running. */
  readonly isBusy = $derived(this.busy.isBusy);

  /** Signs in, and tells the app's other tabs: `false` if the email or password is not valid. */
  readonly signIn = (credentials: Credentials) => {
    return this.busy.with(() => signIn(credentials));
  };

  /** Signs out, and tells the app's other tabs. */
  readonly signOut = () => {
    return this.busy.with(() => signOut());
  };
}

const [get, set] = createContext<Account>();

/** The signed-in user, and signing in and out, for a component inside the guard. */
export const useCurrentUser = () => {
  return get();
};

/** Sets the account for those inside the guard, from `getCurrentUser()`'s tracked result. */
export const setCurrentUser = (opts: OptionsInput<AccountOptions>) => {
  return set(new Account(opts));
};
