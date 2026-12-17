import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query } from '$app/server';
import * as v from 'valibot';
import { signUp as signUpSetting } from 'virtual:tiny/roles';
import {
  AUTH_COOKIE as COOKIE,
  EmailTakenError,
  getAuth,
  getEvents,
  getUsers,
  TooManyAttemptsError,
  type Session,
  type User,
} from '../server';
import { ErrorCode } from '#lib/errors.js';
import { CurrentPasswordSchema, PasswordSchema } from '#lib/utils/schema.js';
import { report } from '../_report';
import { hooks } from '../server/_server';

/** The longest an email can be, in characters. */
const MAX_EMAIL_LENGTH = 254;

/** An email and password to sign in with: neither empty, else a 400. */
const SignInSchema = v.object({
  email: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(MAX_EMAIL_LENGTH)),
  password: CurrentPasswordSchema,
});

/** An email and password to sign up with: what looks like an email, and a password that can be a new one, else a 400. */
const SignUpSchema = v.object({
  email: v.pipe(v.string(), v.trim(), v.email(), v.maxLength(MAX_EMAIL_LENGTH)),
  password: PasswordSchema,
});

/** Where the cookie is sent: everywhere on the site. */
const PATH = '/';

/** Keeps `session`'s token in the `tiny` cookie, until it expires. */
const setCookie = (session: Session) => {
  // `httpOnly`, and `secure` but on `localhost`, by SvelteKit's defaults
  getRequestEvent().cookies.set(COOKIE, session.token, {
    path: PATH,
    sameSite: 'lax',
    expires: session.expires,
  });
};

const deleteCookie = () => {
  getRequestEvent().cookies.delete(COOKIE, { path: PATH });
};

/**
 * The client's IP address, which attempts to sign in and up are limited by. Where it isn't known, such as without the
 * header that adapter-node's `ADDRESS_HEADER` names, everyone's is the same one.
 */
const getAddress = () => {
  try {
    return getRequestEvent().getClientAddress();
  } catch {
    return 'unknown';
  }
};

/** `seconds` as a wait to read: `40 seconds`, `3 minutes`. */
const formatWait = (seconds: number) => {
  const [count, unit] = seconds < 60 ? [seconds, 'second'] : [Math.ceil(seconds / 60), 'minute'];
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
};

/** Runs `cb`, which signs in or up: rejects with a 429 if it was tried too often. */
const withAttempts = async <T>(cb: () => Promise<T>) => {
  try {
    return await cb();
  } catch (err) {
    if (err instanceof TooManyAttemptsError) {
      const message = `Too many attempts. Try again in ${formatWait(err.seconds)}.`;
      error(429, message, { code: ErrorCode.tooManyAttempts });
    }
    throw err;
  }
};

/** Whether someone may sign up: anyone, unless the app's `roles.ts` says `signUp: false`; then only its first user. */
const maySignUp = async () => {
  return signUpSetting !== false || !(await getUsers().hasUsers());
};

/**
 * Whether the sign-in form offers to sign up.
 *
 * @public
 */
export const canSignUp = query(async () => {
  return await maySignUp();
});

/** Who is signed in. */
export type CurrentUser = {
  /** The signed-in user, as they are now; `undefined` if the token isn't valid, or they no longer exist. */
  user: User | undefined;
  /** Whether the token was made with another role than the user's now: `renew` makes one with theirs. */
  isRoleChanged: boolean;
};

/**
 * Who is signed in, from the `tiny` cookie's token, when asked. The commands that change the cookie refresh it; a
 * change made elsewhere (their role, or deleting them) shows once it is refreshed, or the page is loaded again.
 *
 * @public
 */
export const getCurrentUser = query(async () => {
  const { cookies, locals } = getRequestEvent();
  const token = cookies.get(COOKIE);
  const verified = token ? await locals.auth.verifyToken(token) : undefined;
  if (!verified) {
    return { user: undefined, isRoleChanged: false };
  }
  return { user: verified.user, isRoleChanged: verified.role !== verified.user.role };
});

/**
 * Signs a user in and keeps their token in the `tiny` cookie, until it expires. Rejects with a 401 if the password isn't
 * theirs, and with a 429 if it was tried too often.
 *
 * @public
 */
export const signIn = command(SignInSchema, async (credentials): Promise<User> => {
  const session = await withAttempts(() => getAuth().signIn({ ...credentials, address: getAddress() }));
  if (!session) {
    error(401, 'Email or password is not valid', { code: ErrorCode.invalidCredentials });
  }
  setCookie(session);
  await getCurrentUser().refresh();
  return session.user;
});

/**
 * Adds a user, a `visitor` (an `admin` if they are the first), signs them in and keeps their token in the `tiny`
 * cookie, until it expires, then tells the admins (`user-did-sign-up`) and calls the app's `onSignedUp`. Rejects with a
 * 403 if the app has sign-up closed, a 409 if the email is used, and a 429 if it was tried too often.
 *
 * @public
 */
export const signUp = command(SignUpSchema, async ({ email, password }): Promise<User> => {
  if (!(await maySignUp())) {
    error(403, "Signing up isn't open", { code: ErrorCode.signUpClosed });
  }
  let session;
  try {
    session = await withAttempts(() => getAuth().signUp({ email, password, address: getAddress() }));
  } catch (err) {
    if (err instanceof EmailTakenError) {
      error(409, 'Email is already used', { code: ErrorCode.emailTaken });
    }
    throw err;
  }
  setCookie(session);
  getEvents().sendToRole('admin', 'user-did-sign-up', { id: session.user.id, email: session.user.email });
  try {
    await hooks.onSignedUp?.({ user: session.user, event: getRequestEvent() });
  } catch (err) {
    // The user has signed up anyway: the app's hook failing doesn't undo that
    report({
      message: `onSignedUp failed for ${session.user.email}`,
      error: err,
      context: { userId: session.user.id },
    });
  }
  await getCurrentUser().refresh();
  return session.user;
});

/**
 * Signs out of the `tiny` cookie's token, if there is one, and deletes the cookie: copies of the token aren't valid from
 * then on either. The user stays signed in elsewhere.
 *
 * @public
 */
export const signOut = command(async () => {
  const { cookies } = getRequestEvent();
  const token = cookies.get(COOKIE);
  if (token) {
    await getAuth().signOut(token);
  }
  deleteCookie();
  await getCurrentUser().refresh();
});

/**
 * Renews the `tiny` cookie's token: a new one, valid from now, in its place. Resolves to its user, or `undefined`,
 * deleting the cookie, if there is no valid token or its user no longer exists.
 *
 * @public
 */
export const renew = command(async (): Promise<User | undefined> => {
  const token = getRequestEvent().cookies.get(COOKIE);
  const session = token ? await getAuth().renew(token) : undefined;
  if (!session) {
    deleteCookie();
    await getCurrentUser().refresh();
    return undefined;
  }
  setCookie(session);
  await getCurrentUser().refresh();
  return session.user;
});
