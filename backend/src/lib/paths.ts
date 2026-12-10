import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';
import { backendBase } from 'virtual:tiny/backend';

/** Where the backend is mounted: `''` standalone, e.g. `'/_admin'` when embedded. For links use `resolve()` from `$app/paths`. */
export { backendBase };

/**
 * `resolve()` for the backend's own routes:
 *
 *   resolveBackend('/(nav)/[resource]', { resource: 'messages' });
 *
 * An app that embeds the backend types `resolve` by its own routes, with the backend's under its base, so it would
 * refuse them; use it in `.svelte` files too, for the same links everywhere.
 */
export const resolveBackend = (route: string, params?: Record<string, string>): ResolvedPathname => {
  return resolve(...([route, params] as unknown as Parameters<typeof resolve>));
};
