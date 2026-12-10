import { isHttpError } from '@sveltejs/kit';

/**
 * What `assertRole` rejects with, as a 401, when the token was made with another role than the user's now: renewing
 * it (`withRenewal`) signs them in with the new one.
 */
export const ROLE_CHANGED = 'Role changed, sign in again';

/** Whether `error` is `assertRole`'s rejection for a token made with another role than the user's now. */
export const isRoleChanged = (error: unknown): boolean => {
  return isHttpError(error, 401) && error.body.message === ROLE_CHANGED;
};
