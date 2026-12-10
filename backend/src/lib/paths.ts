import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';

/**
 * `resolve()` for the backend's own routes, `/_admin/…` and `/_public/…`:
 *
 *   resolveBackend('/_admin/(nav)/[resource]', { resource: 'messages' });
 *
 * An app that embeds the backend types `resolve` by its own routes, which don't include the backend's mirrored ones,
 * so it would refuse them; use it in `.svelte` files too, for the same links everywhere.
 */
export const resolveBackend = (route: string, params?: Record<string, string>): ResolvedPathname => {
  return resolve(...([route, params] as unknown as Parameters<typeof resolve>));
};
