import { OptionsModel } from '#lib/utils/models.js';
import { type OptionsInput } from '#lib/utils/options.js';
import type { Component } from 'svelte';
import type { ResolvedPathname } from '$app/types';
import type { Action } from '#lib/utils/action.svelte.js';
import type { AnyResourceList, ResourceData, ResourceDefaults, ResourceItem, ResourceListModelOptions } from './define';

// `L` isn't limited to a list with `extends`: a row's props name the list, whose `component` is the row, and checking
// the one against the other makes their types circular

/** The props of a list resource's row component. */
export type ResourceListItemProps<I extends ResourceItem, L = AnyResourceList> = {
  /** The list it is a row of. */
  list: L;
  /** The item it renders, from the list's loader. */
  item: I;
};

/** What a list resource's default row shows for an item. */
export type ResourceListItemLabel = {
  /** The row's first line. */
  label: string;
  /** The row's second line, if any. */
  description?: string;
};

/**
 * A list resource's items in the sidebar, given to `list` as its `list.model`. It holds `items`, as the resource's
 * `list.load` returns them, and says how each row shows its item: `label` returns what the default row shows, or
 * `component` renders the row itself, given the list back as its `list` prop and the item as its `item`. Its
 * `defaults` are a new item's data, `D` being what the resource's editor edits:
 *
 *   export class GalleriesList extends ResourceList<GallerySummary, Gallery> {
 *     readonly defaults: ResourceDefaults<Gallery> = { name: '', permalink: '', files: [] };
 *
 *     readonly label = (item: GallerySummary) => {
 *       return { label: item.name, description: item.permalink };
 *     };
 *   }
 *
 * Without a `label` or `component`, its rows show their item's `id`.
 */
export abstract class ResourceList<
  I extends ResourceItem = ResourceItem,
  D extends ResourceData = ResourceData,
> extends OptionsModel<ResourceListModelOptions<I>> {
  readonly resource = $derived(this.opts.resource);
  /** The resource's items, from its `list.load`. */
  readonly items = $derived(this.opts.items);

  /**
   * Runs while the list is in the sidebar, in an `$effect`: again when what it reads changes, and what it returns, if
   * anything, cleans up before it runs again and once the list is gone. Such as refreshing its items each minute:
   *
   *   protected readonly effect = () => {
   *     const interval = setInterval(() => {
   *       void getUserList().refresh();
   *     }, 60_000);
   *     return () => {
   *       clearInterval(interval);
   *     };
   *   };
   */
  declare protected readonly effect?: () => void | (() => void);

  constructor(opts: OptionsInput<ResourceListModelOptions<I>>) {
    super(opts);
    $effect(() => {
      return this.effect?.();
    });
  }

  /**
   * A new item's data, for its editor in the "Add new" floater, which creates it with the editor's `create`. Items
   * can't be added if left out, unless by `add`.
   */
  declare readonly defaults?: ResourceDefaults<D>;

  /**
   * Adds a new item at once from the "Add new" button, without the floater or `defaults`: its `action` returns the new
   * item's id, whose screen opens next, or `undefined` if it added none. If it throws, a popup says why. The button
   * follows its `isDisabled` and `isHidden`. Left out, the floater edits the new item, from `defaults`, and the editor's
   * `create` creates it:
   *
   *   readonly add = createAction({
   *     action: async () => {
   *       const id = createId();
   *       await createMessage({ id, message: '' });
   *       return id;
   *     },
   *   });
   */
  declare readonly add?: Action<() => Promise<string | undefined>>;

  /**
   * The resource's public page, if it has one, for its list's header and, while an item without one of its own is
   * open, the preview:
   *
   *   readonly frontend = asAction(resolve('/daily'));
   */
  declare readonly frontend?: Action<ResolvedPathname>;

  /** What the default row shows for `item`. Left out, its `id`. */
  declare readonly label?: (item: I) => ResourceListItemLabel;

  /** Renders an item's row, inside its link, in place of the default row's `label`. */
  // No exports and no bindable props: what Svelte types a row component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  declare readonly component?: Component<ResourceListItemProps<I, this>, {}, ''>;
}
