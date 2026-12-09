import type { Busy } from '#lib/busy.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import type { OptionsInput } from '#lib/utils/options.svelte.js';
import type { RemoteCommand, RemoteQuery, RemoteQueryFunction } from '$app/server';
import type { Component } from 'svelte';
import { sentenceCase } from 'text-sentence-case';
import type { ResourceEditor } from './editor.svelte';

/** What a resource's editor edits, as its loader returns it. */
export type ResourceData = Data;

/** One of a list resource's items, as its `list` loader returns them: enough for the sidebar. */
export type ResourceItem = { id: string };

/** Loads a list resource's items: a remote `query` with no argument. */
export type ResourceListLoader<I extends ResourceItem = ResourceItem> = RemoteQueryFunction<void, I[]>;

/** Loads one of a list resource's items by its `id`, for its editor: a remote `query` taking a string. */
export type ResourceItemLoader<D extends ResourceData = ResourceData> = RemoteQueryFunction<string, D>;

/** Loads a single resource's data, for its editor: a remote `query` with no argument. */
export type ResourceSingleLoader<D extends ResourceData = ResourceData> = RemoteQueryFunction<void, D>;

/**
 * Saves a resource's data, as edited: a remote `command` taking it, `data` with the fields' values over it.
 * The editor asks for its queries to be refreshed with it (its `edit.load`'s, and its `list.load`'s for a list
 * resource): the command must refresh them, or they fail with a 400. With `refresh()`, or with `requested()` for
 * instances whose arguments it doesn't know:
 *
 *   export const saveMessage = command(schema, async (message) => {
 *     await update(message);
 *     await Promise.all([getMessage(message.id).refresh(), getMessages().refresh()]);
 *   });
 */
export type ResourceSaveCommand<D extends ResourceData = ResourceData> = RemoteCommand<D, unknown>;

/**
 * Deletes one of a list resource's items: a remote `command` taking its data, as loaded. The editor asks for the
 * list's query to be refreshed with it: the command must refresh it, or it fails with a 400:
 *
 *   export const deleteMessage = command(v.object({ id: v.string() }), async ({ id }) => {
 *     await remove(id);
 *     await getMessages().refresh();
 *   });
 */
export type ResourceDeleteCommand<D extends ResourceData = ResourceData> = RemoteCommand<D, unknown>;

/** What a resource's editor is created with. */
export type ResourceEditorOptions<D extends ResourceData = ResourceData> = {
  /** The resource whose data it edits. */
  resource: Resource;
  /** Whether `data` is yet to be saved for the first time. */
  isNew: boolean;
  /** The data it edits, from the resource's loader. */
  data: D;
  /** The query `data` comes from: refreshed with a save. */
  query: RemoteQuery<D>;
  /** Busy while it saves or deletes. */
  busy: Busy;
};

/** A resource's editor class: a `ResourceEditor` subclass for its data. */
export type ResourceOptionsEditor<
  D extends ResourceData = ResourceData,
  E extends ResourceEditor<D> = ResourceEditor<D>,
> = new (opts: OptionsInput<ResourceEditorOptions<D>>) => E;

/** The props of a list resource's row component. */
export type ResourceListItemProps<I extends ResourceItem = ResourceItem> = {
  /** The item it renders, from the list's loader. */
  item: I;
};

/** How a list resource's items are loaded and shown in the sidebar. */
export type ResourceListOptions<I extends ResourceItem = ResourceItem> = {
  /** Its items, for the sidebar. */
  load: ResourceListLoader<I>;
  /** Renders an item's row in the sidebar, inside its link; the item's `id` if left out. */
  component?: Component<ResourceListItemProps<I>>;
};

/** How a resource's data is loaded and edited on its screen. */
export type ResourceEditOptions<
  L,
  D extends ResourceData = ResourceData,
  E extends ResourceEditor<D> = ResourceEditor<D>,
> = {
  /** Its data, for its editor. */
  load: L;
  /** Edits the data on its screen: a `ResourceEditor` subclass, such as `MessagesEdit`. */
  component: ResourceOptionsEditor<D, E>;
  /** Saves the data, as edited. */
  save: ResourceSaveCommand<D>;
};

type BaseResourceOptions = {
  /** Shown in the sidebar's tooltip and the screens' headers; its name in sentence case if left out. */
  label?: string;
  /** Sidebar icon. */
  icon: Component;
};

export type ListResourceOptions<
  I extends ResourceItem = ResourceItem,
  D extends ResourceData = ResourceData,
  E extends ResourceEditor<D> = ResourceEditor<D>,
> = BaseResourceOptions & {
  /** Its items in the sidebar. */
  list: ResourceListOptions<I>;
  /** One item on its screen, loaded by its `id`. */
  edit: ResourceEditOptions<ResourceItemLoader<D>, D, E> & {
    /** Deletes the item; it can't be deleted if left out. */
    delete?: ResourceDeleteCommand<D>;
  };
};

export type SingleResourceOptions<
  D extends ResourceData = ResourceData,
  E extends ResourceEditor<D> = ResourceEditor<D>,
> = BaseResourceOptions & {
  /** Its screen. */
  edit: ResourceEditOptions<ResourceSingleLoader<D>, D, E>;
};

/** Many items: a list of them in the sidebar and a screen for each. */
export type ListResource<
  I extends ResourceItem = ResourceItem,
  D extends ResourceData = ResourceData,
  E extends ResourceEditor<D> = ResourceEditor<D>,
> = {
  kind: 'list';
  /** Its name in the admin's URLs. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & ListResourceOptions<I, D, E>;

/** One of a kind (an index page, overall settings, …): a single screen. */
export type SingleResource<D extends ResourceData = ResourceData, E extends ResourceEditor<D> = ResourceEditor<D>> = {
  kind: 'single';
  /** Its name in the admin's URLs. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & SingleResourceOptions<D, E>;

export type Resource = ListResource | SingleResource;

/** A resource's `label`, or its name in sentence case (`site_settings` → `Site settings`). */
const labelFor = (name: string, label: string | undefined) => {
  return label ?? sentenceCase(name);
};

const builders = {
  // Typed by their own loaders and editor; only ever used with those loaders' data and that editor's component.
  // The editor is a type parameter so that its `component`, typed by `this`, is checked against the subclass:
  // against `ResourceEditor<D>` itself it would have to take any editor, not just its own.
  list: <I extends ResourceItem, D extends ResourceData, E extends ResourceEditor<D>>(
    name: string,
    opts: ListResourceOptions<I, D, E>,
  ): Resource => {
    const resource: ListResource<I, D, E> = { kind: 'list', name, ...opts, label: labelFor(name, opts.label) };
    return resource as unknown as ListResource;
  },
  single: <D extends ResourceData, E extends ResourceEditor<D>>(
    name: string,
    opts: SingleResourceOptions<D, E>,
  ): Resource => {
    const resource: SingleResource<D, E> = { kind: 'single', name, ...opts, label: labelFor(name, opts.label) };
    return resource as unknown as SingleResource;
  },
};

export type ResourceBuilders = typeof builders;

/**
 * The admin's resources, in sidebar order. Default-export them from the app's `src/tiny/resources.ts`.
 * Their data comes from the app's own remote queries:
 *
 *   export default defineResources(({ list, single }) => [
 *     list('messages', {
 *       label: 'Messages',
 *       icon,
 *       list: { load: getMessages, component: MessageItem },
 *       edit: { load: getMessage, component: MessagesEdit, save: saveMessage, delete: deleteMessage },
 *     }),
 *     single('settings', {
 *       icon, // labelled 'Settings'
 *       edit: { load: getSettings, component: SettingsEdit, save: saveSettings },
 *     }),
 *   ]);
 */
export const defineResources = (cb: (builders: ResourceBuilders) => Resource[]): Resource[] => {
  const resources = cb(builders);
  const seen = new Set<string>();
  for (const resource of resources) {
    if (seen.has(resource.name)) {
      throw new Error(`[tiny] Resource '${resource.name}' is defined more than once`);
    }
    seen.add(resource.name);
  }
  return resources;
};
