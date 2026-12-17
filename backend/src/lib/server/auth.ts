import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import type { VerifiedToken } from '@ampatspell/tiny-server';
import type { User } from './index';
import { ErrorCode } from '#lib/errors.js';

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

/** The `tiny` cookie's token, verified: its user, as they are now, its session's id and the role it was made with. */
export const getVerifiedToken = async (): Promise<VerifiedToken<Tiny.Role> | undefined> => {
  const { cookies, locals } = getRequestEvent();
  const token = cookies.get(AUTH_COOKIE);
  if (!token) {
    return undefined;
  }
  return locals.auth.verifyToken(token);
};

/**
 * What an assert's check resolves to: `true` if the user may go on, else why not: a message (code
 * `ErrorCode.forbidden`), or a message and its own code.
 */
export type AssertResult = true | string | { message: string; code: ErrorCode };

/**
 * Resolves to the signed-in user, if `check` (if given) resolves to `true` for them. Rejects with a 401 if no one is
 * signed in, or a 403 with what `check` resolved to:
 *
 *   const user = await assertUser((user) => user.role !== 'visitor' || 'Visitors can not do this');
 */
export const assertUser = async (check?: (user: User) => Promise<AssertResult> | AssertResult): Promise<User> => {
  const user = await getSignedInUser();
  if (!user) {
    error(401, 'Not signed in', { code: ErrorCode.notSignedIn });
  }
  if (check) {
    const result = await check(user);
    if (typeof result === 'string') {
      error(403, result, { code: ErrorCode.forbidden });
    } else if (result !== true) {
      error(403, result.message, { code: result.code });
    }
  }
  return user;
};

/**
 * Resolves to the signed-in user, if their role is one of `roles`; else rejects as `assertUser`:
 *
 *   await assertRole('admin', 'editor');
 *
 * Only those named: an admin isn't let in without `admin`. Rejects with a 401, code `ErrorCode.roleChanged`, if their
 * token was made with another role than theirs now: the client renews it (a query can't set the cookie).
 */
export const assertRole = async (...roles: [Tiny.Role, ...Tiny.Role[]]): Promise<User> => {
  const verified = await getVerifiedToken();
  if (!verified) {
    error(401, 'Not signed in', { code: ErrorCode.notSignedIn });
  }
  const { user } = verified;
  if (verified.role !== user.role) {
    error(401, 'Role changed, sign in again', { code: ErrorCode.roleChanged });
  }
  if (!roles.includes(user.role)) {
    error(403, 'Role does not match required', { code: ErrorCode.forbidden });
  }
  return user;
};

/**
 * Resolves to the signed-in user, if they are the user `id`; else rejects as `assertUser`, a 403 with code
 * `ErrorCode.userMismatch`.
 */
export const assertId = async (id: string): Promise<User> => {
  return assertUser((user) => {
    return user.id === id || { message: 'User id does not match', code: ErrorCode.userMismatch };
  });
};
