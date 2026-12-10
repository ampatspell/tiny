import { useBroadcastChannel } from '#lib/broadcast.svelte.js';
import { isRoleChanged } from './index';
import { getCurrentUser, renew } from './auth.remote';

/** The renewal in progress, if any. */
let renewing: Promise<boolean> | undefined;

/**
 * Renews the `tiny` cookie's token, for the user's role as it is now, and tells the app's other tabs. Resolves to
 * whether it did: not if they were signed out instead (the token or the user is gone).
 */
export const renewToken = (): Promise<boolean> => {
  // One at a time: the guard and a command may both ask for it at once
  renewing ??= (async () => {
    try {
      const user = await renew();
      useBroadcastChannel().notifyTokenDidChange();
      return user !== undefined;
    } finally {
      renewing = undefined;
    }
  })();
  return renewing;
};

/**
 * Runs `cb`, typically calling a remote `command`. If it rejects because the user's role changed (`isRoleChanged`),
 * refreshes `getCurrentUser`, so the guard asks them to renew their token, and rejects as it did:
 *
 *   await withRoleChanged(() => saveMessage({ … }));
 */
export const withRoleChanged = async <T>(cb: () => Promise<T>): Promise<T> => {
  try {
    return await cb();
  } catch (error) {
    if (isRoleChanged(error)) {
      await getCurrentUser().refresh();
    }
    throw error;
  }
};
