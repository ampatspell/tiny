import { query } from '$app/server';
import { assertRole } from '@ampatspell/tiny/server';

/**
 * Throws an error tiny reports to `onError`, to try `src/tiny/errors.ts` out, for a user with the `foobar` role: anyone
 * else gets a 403, which isn't reported.
 */
export const blowUp = query(async () => {
  await assertRole('foobar');
  throw new Error('Blew up on purpose');
});
