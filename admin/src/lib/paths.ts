import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';
import { adminBase } from 'virtual:tiny/client';

/** Where the admin is mounted: `''` standalone, e.g. `'/_admin'` when embedded. For links use `resolve()` from `$app/paths`. */
export { adminBase };

/**
 * `resolve()` for the admin's own routes, from `.ts` files:
 *
 *   resolveAdmin('/(nav)/[entity]', { entity: 'messages' });
 *
 * An app that embeds the admin types `resolve` by its own routes, with the admin's under its base, so it would
 * refuse them; `.svelte` files can use `resolve` directly, as the app does not type-check them.
 */
export const resolveAdmin = (route: string, params?: Record<string, string>): ResolvedPathname => {
  return resolve(...([route, params] as unknown as Parameters<typeof resolve>));
};
