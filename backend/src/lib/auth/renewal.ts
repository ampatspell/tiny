import { useBroadcastChannel } from '#lib/broadcast.svelte.js';
import { renew } from './auth.remote';

/** The renewal in progress, if any. */
let renewing: Promise<boolean> | undefined;

/**
 * Renews the `tiny` cookie's token, for the user's role as it is now, and tells the app's other tabs. Resolves to
 * whether it did: not if they were signed out instead (the token or the user is gone).
 */
export const renewToken = (): Promise<boolean> => {
  // One at a time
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
