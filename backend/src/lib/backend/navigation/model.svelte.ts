import type { OptionsInput } from '#lib/utils/options.js';
import { OptionsModel } from '#lib/utils/models.js';
import { page } from '$app/state';
import type { ResolvedPathname } from '$app/types';
import type { Component } from 'svelte';

type Comparator = (current: string, route: string) => boolean;

/** The route or one below it: `/messages` matches `/messages/1`, not `/messages2`. */
export const startsWith: Comparator = (current, route) =>
  current === route || current.startsWith(route.endsWith('/') ? route : route + '/');
export const equals: Comparator = (current, route) => current === route;

export type NavigationItemOptions = {
  icon: Component;
  name: string;
  route: ResolvedPathname;
  cmp?: Comparator;
  select?: (id: string) => ResolvedPathname;
  /** Whether a line is below it. */
  isSeparated?: boolean;
};

/** One of the navigation's links. */
export class Item extends OptionsModel<NavigationItemOptions> {
  protected readonly meta = this.defineMeta({ serialized: ['name', 'isCurrent'] });

  readonly icon = $derived(this.opts.icon);
  readonly name = $derived(this.opts.name);
  readonly route = $derived(this.opts.route);
  readonly select = $derived(this.opts.select);
  readonly isSeparated = $derived(this.opts.isSeparated ?? false);

  /** Whether the page is the one it links to or below it, unless its `cmp` says otherwise. */
  readonly isCurrent = $derived.by(() => {
    const { pathname } = page.url;
    if (pathname) {
      const cmp = this.opts.cmp ?? startsWith;
      return cmp(pathname, this.route);
    }
    return false;
  });
}

export const createItem = (opts: OptionsInput<NavigationItemOptions>) => {
  return new Item(opts);
};
