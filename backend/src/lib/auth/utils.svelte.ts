import { useBroadcastChannel } from '#lib/broadcast.svelte.js';
import { signIn as signInCommand, signOut as signOutCommand, signUp as signUpCommand } from './auth.remote';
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
export const signIn = async (credentials: Credentials): Promise<boolean> => {
  return signingIn(ErrorCode.invalidCredentials, () => signInCommand(credentials));
};

/** Signs up, as a `visitor` (an `admin` if they are the first), and tells the app's other tabs: `false` if the email is used. */
export const signUp = async (credentials: Credentials): Promise<boolean> => {
  return signingIn(ErrorCode.emailTaken, () => signUpCommand(credentials));
};

/** Signs out, and tells the app's other tabs. */
export const signOut = async (): Promise<void> => {
  await signOutCommand();
  useBroadcastChannel().notifyTokenDidChange();
};
