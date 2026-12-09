import { dashboard as appDashboard } from 'virtual:tiny/client';
import type { Component } from 'svelte';
import { sentenceCase } from 'text-sentence-case';

/** A dashboard item: one of the app's `src/tiny/dashboard/*.svelte`, loaded. */
export type DashboardItem = {
  /** Its file name without extension (`01-messages`). */
  name: string;
  /**
   * Its section's title: its module's `title` export, or its name in sentence case without the order prefix.
   */
  title: string;
  component: Component;
};

/** Its file name without extension: `/src/tiny/dashboard/01-messages.svelte` → `01-messages`. */
const nameFor = (path: string) => {
  return path.slice(path.lastIndexOf('/') + 1, -'.svelte'.length);
};

/** `01-messages` → `Messages`. */
const titleFor = (name: string) => {
  return sentenceCase(name.replace(/^\d+[-_]?/, ''));
};

/**
 * The app's dashboard items (`src/tiny/dashboard/*.svelte`), all of them loaded, in file name order (prefix
 * them, `01-messages.svelte`, to order them); none when it has none. Each one renders its content only: the
 * dashboard puts it in a section with its title. Its module script may export its title:
 *
 *   export const title = 'Latest';
 */
export const loadDashboard = async (): Promise<DashboardItem[]> => {
  const entries = Object.entries(appDashboard).sort(([a], [b]) => a.localeCompare(b));
  return await Promise.all(
    entries.map(async ([path, load]) => {
      const name = nameFor(path);
      const { default: component, title } = await load();
      return {
        name,
        title: title ?? titleFor(name),
        component,
      };
    }),
  );
};
