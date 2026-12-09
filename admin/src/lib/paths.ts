import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';
import { adminBase } from 'virtual:tiny/client';

/** Where the admin is mounted: `''` standalone, e.g. `'/_admin'` when embedded. For links use `resolve()` from `$app/paths`. */
export { adminBase };

/**
 * `resolve()` for the admin's own routes:
 *
 *   resolveAdmin('/(nav)/[resource]', { resource: 'messages' });
 *
 * An app that embeds the admin types `resolve` by its own routes, with the admin's under its base, so it would
 * refuse them; use it in `.svelte` files too, for the same links everywhere.
 */
export const resolveAdmin = (route: string, params?: Record<string, string>): ResolvedPathname => {
  return resolve(...([route, params] as unknown as Parameters<typeof resolve>));
};
