import { resolveAdmin } from '#lib/paths.js';
import { findResource } from '#lib/resources/registry.js';
import type { ResolvedPathname } from '$app/types';
import { dashboard as appDashboard } from 'virtual:tiny/client';
import type { Component } from 'svelte';
import { sentenceCase } from 'text-sentence-case';

/** A dashboard item: one of the app's `src/tiny/dashboard/*.svelte`, loaded. */
export type DashboardItem = {
  /** Its file name without extension (`01-messages`). */
  name: string;
  /**
   * Its section's title: its module's `title` export, or its resource's label, or its name in sentence case
   * without the order prefix.
   */
  title: string;
  /** Where clicking it goes: its resource's screen, when its module exports `resource`. */
  route: ResolvedPathname | undefined;
  component: Component;
};

/** Its file name without extension: `/src/tiny/dashboard/01-messages.svelte` → `01-messages`. */
const nameFor = (path: string) => path.slice(path.lastIndexOf('/') + 1, -'.svelte'.length);

/** `01-messages` → `Messages`. */
const titleFor = (name: string) => sentenceCase(name.replace(/^\d+[-_]?/, ''));

/**
 * The app's dashboard items (`src/tiny/dashboard/*.svelte`), all of them loaded, in file name order (prefix
 * them, `01-messages.svelte`, to order them); none when it has none. Each one renders its content only: the
 * dashboard puts it in a section with its title. Its module script may export:
 *
 *   export const resource = 'messages'; // links it to the resource's screen, titled with its label
 *   export const title = 'Latest';      // its title, over the resource's label
 *
 * A linked item is a link as a whole: it can't have links of its own.
 */
export const loadDashboard = async (): Promise<DashboardItem[]> => {
  const entries = Object.entries(appDashboard).sort(([a], [b]) => a.localeCompare(b));
  return await Promise.all(
    entries.map(async ([path, load]) => {
      const name = nameFor(path);
      const { default: component, title, resource: resourceName } = await load();
      const resource = resourceName === undefined ? undefined : findResource(resourceName);
      if (resourceName !== undefined && !resource) {
        throw new Error(`[tiny] Dashboard item '${name}' links to resource '${resourceName}', which there is not`);
      }
      return {
        name,
        title: title ?? resource?.label ?? titleFor(name),
        route: resource && resolveAdmin('/(nav)/[resource]', { resource: resource.name }),
        component,
      };
    }),
  );
};
