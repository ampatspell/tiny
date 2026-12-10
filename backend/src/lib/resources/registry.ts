import { resources as appResources } from 'virtual:tiny/resources';
import type { Resource } from './define';

/** The app's resources (`src/tiny/resources.ts`), in sidebar order; none when it has no such file. */
export const resources = (appResources ?? []) as Resource[];

/** The resource named in a URL, if there is one. */
export const findResource = (name: string): Resource | undefined => {
  return resources.find((resource) => resource.name === name);
};

/** The resource for a name the route's load (`[resource]/+layout.ts`) vouched for. */
export const resourceFor = (name: string): Resource => {
  const resource = findResource(name);
  if (!resource) {
    throw new Error(`[tiny] There is no resource '${name}'`);
  }
  return resource;
};
