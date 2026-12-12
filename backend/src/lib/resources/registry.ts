import { resources as appResources } from 'virtual:tiny/resources';
import type { Resource } from './define';

/** The app's resources (`src/tiny/resources.ts`), in sidebar order; none when it has no such file. */
export const resources = (appResources ?? []) as Resource[];

/** The app's resources shown in the sidebar: those without `isHidden`. */
export const visibleResources = resources.filter((resource) => !resource.isHidden);

/** The resource named in a URL, if there is one. */
export const findResource = (name: string) => {
  return resources.find((resource) => resource.name === name);
};

/** The resource for a name the route's load (`[resource]/+layout.ts`) vouched for. */
export const resourceFor = (name: string) => {
  const resource = findResource(name);
  if (!resource) {
    throw new Error(`[tiny] There is no resource '${name}'`);
  }
  return resource;
};
