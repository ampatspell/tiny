import { useBroadcastChannel } from '#lib/broadcast.svelte.js';
import { isRoleChanged } from './index';
import { renew } from './auth.remote';

/**
 * Renews the `tiny` cookie's token, for the user's role as it is now, and tells the app's other tabs. Resolves to
 * whether it did: not if they were signed out instead (the token or the user is gone).
 */
export const renewToken = async (): Promise<boolean> => {
  const user = await renew();
  useBroadcastChannel().notifyTokenDidChange();
  return user !== undefined;
};

/**
 * Runs `cb`, typically calling a remote `command`. If it rejects because the user's role changed (`isRoleChanged`),
 * renews the token and runs it once more; rejects as it did if the token couldn't be renewed:
 *
 *   await withRenewal(() => saveMessage({ … }));
 */
export const withRenewal = async <T>(cb: () => Promise<T>): Promise<T> => {
  try {
    return await cb();
  } catch (error) {
    if (isRoleChanged(error) && (await renewToken())) {
      return await cb();
    }
    throw error;
  }
};
