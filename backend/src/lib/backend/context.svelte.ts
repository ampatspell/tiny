import { resolve } from '$app/paths';
import { useGuard } from '#lib/auth/guard/model.svelte.js';
import TablerCloud from '#lib/icons/tabler--cloud.svelte';
import TablerLayoutDashboard from '#lib/icons/tabler--layout-dashboard.svelte';
import { visibleResources } from '#lib/resources/registry.js';
import { routeFor } from '#lib/resources/routes.js';
import { createItem, equals, type NavigationItemOptions } from './navigation/model.svelte';
import { getter, options } from '#lib/utils/options.svelte.js';
import { createContext } from 'svelte';

/** Creates the admin's backend: its navigation, with the items the signed-in user may see. */
const createBackend = () => {
  const guard = useGuard();

  const all: NavigationItemOptions[] = [
    {
      name: 'Public',
      icon: TablerCloud,
      route: resolve('/'),
      cmp: equals,
    },
    {
      name: 'Dashboard',
      icon: TablerLayoutDashboard,
      route: resolve('/_admin/(nav)'),
      cmp: equals,
    },
    ...visibleResources.map((resource) => ({
      name: resource.label,
      icon: resource.icon,
      route: routeFor(resource),
    })),
  ];

  // Only those the signed-in user may see
  const items = $derived(all.filter((item) => guard.canAccess(item.route)).map((item) => createItem(item)));

  const item = $derived.by(() => {
    const section = items.find((section) => section.isCurrent);
    if (!section) {
      throw new Error('There is no current backend section for the route');
    }
    return section;
  });

  return options(
    {
      items: getter(() => items),
      item: getter(() => item),
    },
    {
      name: 'Backend',
    },
  );
};

/** The admin's backend: its navigation's items, and the current one. */
export type Backend = ReturnType<typeof createBackend>;

const [get, set, has] = createContext<Backend>();

/** Sets the admin's backend for everything below. */
export const setBackend = () => {
  return set(createBackend());
};

/** The admin's backend. */
export const useBackend = () => {
  return get();
};

/** Whether this is in the admin, whose `_admin/+layout.svelte` sets the backend. */
export const isBackend = () => {
  return has();
};
