import { query } from '$app/server';
import { assertRole } from '@ampatspell/tiny/server';

/**
 * Throws an error tiny reports to `onError`, to try `src/tiny/errors.ts` out, for an admin: anyone else gets a 401 or a
 * 403, which aren't reported. The page then throws one in the browser.
 */
export const blowUp = query(async () => {
  await assertRole('admin');
  throw new Error('Blew up on the server on purpose');
});
