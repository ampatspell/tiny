import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query } from '$app/server';
import * as v from 'valibot';
import { AUTH_COOKIE as COOKIE, EmailTakenError, getAuth, type Session, type User } from '../server';
import { ErrorCode } from '#lib/errors.js';

/** An email and password to sign in or up with: neither empty, else a 400. */
const CredentialsSchema = v.object({
  email: v.pipe(v.string(), v.trim(), v.nonEmpty()),
  password: v.pipe(v.string(), v.nonEmpty()),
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

/** Who is signed in. */
export type CurrentUser = {
  /** The signed-in user, as they are now; `undefined` if the token isn't valid, or they no longer exist. */
  user: User | undefined;
  /** Whether the token was made with another role than the user's now: `renew` makes one with theirs. */
  isRoleChanged: boolean;
};

/**
 * Who is signed in, from the `tiny` cookie's token: now, and again each time their user is changed or deleted (their
 * role, here or in another tab or browser). The commands that change the cookie reconnect it.
 */
export const getCurrentUser = query.live(async function* (): AsyncGenerator<CurrentUser> {
  // Read once: the cookie doesn't change during the stream, and the request may not be at hand once it yields
  const { cookies, locals } = getRequestEvent();
  const token = cookies.get(COOKIE);
  if (!token) {
    yield { user: undefined, isRoleChanged: false };
    return;
  }

  let id: string | undefined;
  let isChanged: boolean;
  let wake: (() => void) | undefined;
  const stop = locals.users.onDidChange((changed) => {
    if (changed === id) {
      isChanged = true;
      wake?.();
    }
  });

  try {
    while (true) {
      isChanged = false;
      const verified = await locals.auth.verifyToken(token);
      id = verified?.user.id;
      yield verified
        ? { user: verified.user, isRoleChanged: verified.role !== verified.user.role }
        : { user: undefined, isRoleChanged: false };
      if (!isChanged) {
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
        wake = undefined;
      }
    }
  } finally {
    stop();
  }
});

/** Signs a user in and keeps their token in the `tiny` cookie, until it expires. Rejects with a 401 if not theirs. */
export const signIn = command(CredentialsSchema, async (credentials): Promise<User> => {
  const session = await getAuth().signIn(credentials);
  if (!session) {
    error(401, 'Email or password is not valid', { code: ErrorCode.invalidCredentials });
  }
  setCookie(session);
  await getCurrentUser().reconnect();
  return session.user;
});

/**
 * Adds a user, a `visitor` (an `admin` if they are the first), signs them in and keeps their token in the `tiny`
 * cookie, until it expires. Rejects with a 409 if the email is used.
 */
export const signUp = command(CredentialsSchema, async ({ email, password }): Promise<User> => {
  let session;
  try {
    session = await getAuth().signUp({ email, password });
  } catch (err) {
    if (err instanceof EmailTakenError) {
      error(409, 'Email is already used', { code: ErrorCode.emailTaken });
    }
    throw err;
  }
  setCookie(session);
  await getCurrentUser().reconnect();
  return session.user;
});

/** Signs out of the `tiny` cookie's token, if there is one, and deletes the cookie. */
export const signOut = command(async () => {
  const { cookies } = getRequestEvent();
  const token = cookies.get(COOKIE);
  if (token) {
    await getAuth().signOut(token);
  }
  deleteCookie();
  await getCurrentUser().reconnect();
});

/**
 * Renews the `tiny` cookie's token: a new one, valid from now, in its place. Resolves to its user, or `undefined`,
 * deleting the cookie, if there is no valid token or its user no longer exists.
 */
export const renew = command(async (): Promise<User | undefined> => {
  const token = getRequestEvent().cookies.get(COOKIE);
  const session = token ? await getAuth().renew(token) : undefined;
  if (!session) {
    deleteCookie();
    await getCurrentUser().reconnect();
    return undefined;
  }
  setCookie(session);
  await getCurrentUser().reconnect();
  return session.user;
});
