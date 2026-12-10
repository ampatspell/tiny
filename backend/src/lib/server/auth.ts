import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import type { VerifiedToken } from '@tiny/server';
import type { User } from './index';

/** The cookie the signed-in user's token is kept in. */
export const AUTH_COOKIE = 'tiny';

/**
 * The signed-in user, for the request being handled: the one the `tiny` cookie's token is for, as they are now, if it
 * is valid and they still exist; else `undefined`.
 */
export const getSignedInUser = async (): Promise<User | undefined> => {
  const verified = await getVerifiedToken();
  return verified?.user;
};

/** The `tiny` cookie's token, verified: its user, as they are now, and the role it was made with. */
const getVerifiedToken = async (): Promise<VerifiedToken<Tiny.Role> | undefined> => {
  const { cookies, locals } = getRequestEvent();
  const token = cookies.get(AUTH_COOKIE);
  if (!token) {
    return undefined;
  }
  return locals.auth.verifyToken(token);
};

/** What `assertRole` rejects with, as a 401, when the token's role is no longer the user's: the client signs out. */
export const ROLE_CHANGED = 'Role changed, sign in again';

/** What the asserts reject with, as a 401, when no one is signed in. */
const NOT_SIGNED_IN = 'Not signed in';

/** What an assert's check resolves to: `true` if the user may go on, else why not. */
export type AssertResult = true | string;

/**
 * Resolves to the signed-in user, if `check` (if given) resolves to `true` for them. Rejects with a 401 if no one is
 * signed in, or a 403 with what `check` resolved to:
 *
 *   const user = await assertUser((user) => user.role !== 'visitor' || 'Visitors can not do this');
 */
export const assertUser = async (check?: (user: User) => Promise<AssertResult> | AssertResult): Promise<User> => {
  const user = await getSignedInUser();
  if (!user) {
    error(401, NOT_SIGNED_IN);
  }
  if (check) {
    const result = await check(user);
    if (result !== true) {
      error(403, result);
    }
  }
  return user;
};

/**
 * Resolves to the signed-in user, if their role is `role`; else rejects as `assertUser`. Rejects with a 401,
 * `ROLE_CHANGED`, if their token was made with another role than theirs now: the client signs out (a query can't
 * delete the cookie).
 */
export const assertRole = async (role: Tiny.Role): Promise<User> => {
  const verified = await getVerifiedToken();
  if (!verified) {
    error(401, NOT_SIGNED_IN);
  }
  const { user } = verified;
  if (verified.role !== user.role) {
    error(401, ROLE_CHANGED);
  }
  if (user.role !== role) {
    error(403, 'Role does not match required');
  }
  return user;
};

/** Resolves to the signed-in user, if they are the user `id`; else rejects as `assertUser`. */
export const assertId = async (id: string): Promise<User> => {
  return assertUser((user) => {
    return user.id === id || 'User id does not match';
  });
};
