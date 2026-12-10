import { error } from '@sveltejs/kit';
import { command, getRequestEvent } from '$app/server';
import * as v from 'valibot';
import { AUTH_COOKIE as COOKIE, getAuth, type Session, type User } from '../server';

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

/** Signs a user in and keeps their token in the `tiny` cookie, until it expires. Rejects with a 401 if not theirs. */
export const signIn = command(
  v.object({
    email: v.string(),
    password: v.string(),
  }),
  async (credentials): Promise<User> => {
    const session = await getAuth().signIn(credentials);
    if (!session) {
      error(401, 'Email or password is not valid');
    }
    setCookie(session);
    return session.user;
  },
);

/** Signs out of the `tiny` cookie's token, if there is one, and deletes the cookie. */
export const signOut = command(async () => {
  const { cookies } = getRequestEvent();
  const token = cookies.get(COOKIE);
  if (token) {
    await getAuth().signOut(token);
  }
  deleteCookie();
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
    return undefined;
  }
  setCookie(session);
  return session.user;
});
