import { resolveBackend } from '#lib/paths.js';
import type { ResolvedPathname } from '$app/types';
import type { Resource } from './define';

// Not in the registry: the editor links with these, and the registry imports the app's resources, whose
// editors extend it.

/** A resource's screen: its list, or its editor for a single resource. */
export const routeFor = (resource: Resource): ResolvedPathname => {
  return resolveBackend('/_admin/(nav)/[resource]', { resource: resource.name });
};

/** One of a list resource's items, in its editor. */
export const itemRouteFor = (resource: Resource, id: string): ResolvedPathname => {
  return resolveBackend('/_admin/(nav)/[resource]/[id]', { resource: resource.name, id });
};
