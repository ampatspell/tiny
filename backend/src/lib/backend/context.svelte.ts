import type { OptionsInput } from '#lib/utils/options.js';
import { resolve } from '$app/paths';
import { useGuard, type Guard } from '#lib/auth/guard/model.svelte.js';
import TablerCloud from '#lib/icons/tabler--cloud.svelte';
import TablerLayoutDashboard from '#lib/icons/tabler--layout-dashboard.svelte';
import { visibleResources } from '#lib/resources/registry.js';
import { routeFor } from '#lib/resources/routes.js';
import { equals, createItem, type NavigationItemOptions } from './navigation/model.svelte';
import { OptionsModel } from '#lib/utils/models.js';
import { get, set } from './_context';

export { isBackend } from './_context';

type BackendOptions = {
  /** Who may see which of the items. */
  guard: Guard;
};

/** The admin's backend: its navigation's items, and the current one. */
export class Backend extends OptionsModel<BackendOptions> {
  private readonly all: NavigationItemOptions[] = [
    {
      name: 'Public',
      icon: TablerCloud,
      route: resolve('/'),
      cmp: equals,
      isSeparated: true,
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

  /** Those the signed-in user may see. */
  readonly items = $derived.by(() => {
    const { guard } = this.opts;
    return this.all.filter((item) => guard.canAccess(item.route)).map((item) => createItem(item));
  });

  /** The page's. */
  readonly item = $derived.by(() => {
    const item = this.items.find((item) => item.isCurrent);
    if (!item) {
      throw new Error('There is no current backend section for the route');
    }
    return item;
  });
}

const createBackend = (opts: OptionsInput<BackendOptions>) => {
  return new Backend(opts);
};

/** Sets the admin's backend for everything below. */
export const setBackend = () => {
  return set(createBackend({ guard: useGuard() }));
};

/** The admin's backend. */
export const useBackend = () => {
  return get();
};
