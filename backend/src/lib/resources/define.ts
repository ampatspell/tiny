import type { Busy } from '#lib/busy.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import type { OptionsInput } from '#lib/utils/options.svelte.js';
import type { RemoteQueryFunction } from '$app/server';
import type { ResolvedPathname } from '$app/types';
import type { Component } from 'svelte';
import { sentenceCase } from 'text-sentence-case';
import type { ResourceEditor } from './editor.svelte';
import type { Any } from '#lib/utils/utils.js';
import type { Action } from '#lib/utils/action.svelte.js';

/** What a resource's editor edits, as its loader returns it: identified by its `id`. */
export type ResourceData = Data & { id: string };

/** One of a list resource's items, as its `list` loader returns them: enough for the sidebar. */
export type ResourceItem = { id: string };

/** Loads a list resource's items: a remote `query` with no argument. */
export type ResourceListLoader<I extends ResourceItem = ResourceItem> = RemoteQueryFunction<void, I[]>;

/** Loads one of a list resource's items by its `id`, for its editor: a remote `query` taking a string. */
export type ResourceItemLoader<D extends ResourceData = ResourceData> = RemoteQueryFunction<string, D>;

/** Loads a single resource's data, for its editor: a remote `query` with no argument. */
export type ResourceSingleLoader<D extends ResourceData = ResourceData> = RemoteQueryFunction<void, D>;

/** A list resource's `defaults`: a new item's data, without the `id` it gets when it is created. */
export type ResourceDefaults<D extends ResourceData = ResourceData> = Omit<D, 'id'>;

/** What a resource's editor edits: its loader's data, or a new item's `defaults` with no `id` yet. */
export type ResourceEditorData<D extends ResourceData = ResourceData> = ResourceDefaults<D> & {
  id: string | undefined;
};

/** What a resource's editor is created with. */
export type ResourceEditorOptions<D extends ResourceData = ResourceData> = {
  /** The resource whose data it edits. */
  resource: Resource;
  /** The data it edits, from the resource's loader, or a new item's `defaults` with an `undefined` `id`. */
  data: ResourceEditorData<D>;
  /** Busy while it saves or deletes. */
  busy: Busy;
};

/** A resource's editor for its data `D`, whatever its fields edit: `D` itself or what its `transform` returns. */
export type AnyResourceEditor<D extends ResourceData = ResourceData> = ResourceEditor<D, Any>;

/** A resource's editor class: a `ResourceEditor` subclass for its data. */
export type ResourceOptionsEditor<
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = new (opts: OptionsInput<ResourceEditorOptions<D>>) => E;

/** The props of a list resource's row component. */
export type ResourceListItemProps<I extends ResourceItem = ResourceItem> = {
  /** The item it renders, from the list's loader. */
  item: I;
};

/** What a list resource's row shows for an item, in the sidebar's default row. */
export type ResourceListItemLabel = {
  /** The row's first line. */
  label: string;
  /** The row's second line, if any. */
  description?: string;
};

/**
 * How a list resource's row renders an item: its own `component`, or `fn` returning what the default row shows. They
 * are wrapped in an object because a component is itself a function.
 */
export type ResourceListItem<I extends ResourceItem = ResourceItem> =
  | {
      /** Renders the item's row, inside its link. */
      component: Component<ResourceListItemProps<I>>;
      fn?: never;
    }
  | {
      /** The item's label and description, for the default row. */
      fn: (item: I) => ResourceListItemLabel;
      component?: never;
    };

/** How a list resource's items are loaded and shown in the sidebar. */
export type ResourceListOptions<I extends ResourceItem = ResourceItem> = {
  /** Its items, for the sidebar. */
  load: ResourceListLoader<I>;
  /** How an item's row in the sidebar renders it; the item's `id` if left out. */
  item?: ResourceListItem<I>;
};

/** How a resource's data is loaded and edited on its screen. */
export type ResourceEditOptions<
  L,
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = {
  /** Its data, for its editor. */
  load: L;
  /** Edits the data on its screen: a `ResourceEditor` subclass, such as `MessageEdit`. */
  editor: ResourceOptionsEditor<D, E>;
};

export type BaseResourceOptions = {
  /** Shown in the sidebar's tooltip and the screens' headers; its name in sentence case if left out. */
  label?: string;
  /** Sidebar icon. */
  icon: Component;
  /** Its public page, if it has one: `asAction(resolve('/galleries'))`. */
  frontend?: Action<ResolvedPathname>;
  /** Left out of the sidebar, though its screens can still be opened by URL. */
  isHidden?: boolean;
};

export type ListResourceOptions<
  I extends ResourceItem = ResourceItem,
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = BaseResourceOptions & {
  /** Its items in the sidebar. */
  list: ResourceListOptions<I>;
  /** One item on its screen, loaded by its `id`. */
  edit: ResourceEditOptions<ResourceItemLoader<D>, D, E> & {
    /**
     * A new item's data, for its editor in the "Add new" floater, which creates it with the editor's `create`.
     * Items can't be added if left out.
     */
    defaults?: ResourceDefaults<D>;
  };
};

export type SingleResourceOptions<
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = BaseResourceOptions & {
  /** Its screen. */
  edit: ResourceEditOptions<ResourceSingleLoader<D>, D, E>;
};

/** Many items: a list of them in the sidebar and a screen for each. */
export type ListResource<
  I extends ResourceItem = ResourceItem,
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = {
  kind: 'list';
  /** Its name in the backend's URLs: its key in `defineResources`' object. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & ListResourceOptions<I, D, E>;

/** One of a kind (an index page, overall settings, …): a single screen. */
export type SingleResource<
  D extends ResourceData = ResourceData,
  E extends AnyResourceEditor<D> = AnyResourceEditor<D>,
> = {
  kind: 'single';
  /** Its name in the backend's URLs: its key in `defineResources`' object. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & SingleResourceOptions<D, E>;

export type Resource = ListResource | SingleResource;

/** A resource as `list` or `single` makes it: named, and labelled, by its key in `defineResources`' object. */
export type ResourceDefinition =
  ({ kind: 'list' } & ListResourceOptions) | ({ kind: 'single' } & SingleResourceOptions);

/** A resource's `label`, or its name in sentence case (`site_settings` → `Site settings`). */
const labelFor = (name: string, label: string | undefined) => {
  return label ?? sentenceCase(name);
};

// Typed by their own loaders and editor; only ever used with those loaders' data and that editor's component.
// The editor is a type parameter so that its `component`, typed by `this`, is checked against the subclass:
// against `AnyResourceEditor<D>` itself it would have to take any editor, not just its own.

/** A list resource: its items in the sidebar and a screen for each. */
export const list = <I extends ResourceItem, D extends ResourceData, E extends AnyResourceEditor<D>>(
  opts: ListResourceOptions<I, D, E>,
): ResourceDefinition => {
  return { kind: 'list', ...(opts as unknown as ListResourceOptions) };
};

/** A single resource: one screen. */
export const single = <D extends ResourceData, E extends AnyResourceEditor<D>>(
  opts: SingleResourceOptions<D, E>,
): ResourceDefinition => {
  return { kind: 'single', ...(opts as unknown as SingleResourceOptions) };
};

/**
 * The backend's resources, in sidebar order, each by its name: its key. Default-export them from the app's
 * `src/tiny/resources.ts`. Each is made with `list` or `single`, imported from here; their data comes from the app's
 * own remote queries:
 *
 *   import { defineResources, list, single } from '@ampatspell/tiny/resources/define';
 *
 *   export default defineResources(() => ({
 *     messages: list({
 *       label: 'Messages',
 *       icon,
 *       list: { load: getMessages, item: { fn: (item) => ({ label: item.message }) } },
 *       edit: { load: getMessage, editor: MessagesEdit, defaults: { message: '' } },
 *     }),
 *     settings: single({
 *       icon, // labelled 'Settings'
 *       edit: { load: getSettings, editor: SettingsEdit },
 *     }),
 *   }));
 */
export const defineResources = (cb: () => Record<string, ResourceDefinition>) => {
  return Object.entries(cb()).map(([name, definition]): Resource => {
    return { ...definition, name, label: labelFor(name, definition.label) };
  });
};
