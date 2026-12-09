import type { Busy } from '#lib/busy.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import type { OptionsInput } from '#lib/utils/options.svelte.js';
import type { RemoteCommand, RemoteQuery, RemoteQueryFunction } from '$app/server';
import type { Component } from 'svelte';
import { sentenceCase } from 'text-sentence-case';
import type { EntityEditor } from './editor.svelte';

/** What an entity's editor edits, as its loader returns it. */
export type EntityData = Data;

/** One of a list entity's items, as its `list` loader returns them: enough for the sidebar. */
export type EntityItem = { id: string };

/** Loads a list entity's items: a remote `query` with no argument. */
export type EntityListLoader<I extends EntityItem = EntityItem> = RemoteQueryFunction<void, I[]>;

/** Loads one of a list entity's items by its `id`, for its editor: a remote `query` taking a string. */
export type EntityItemLoader<D extends EntityData = EntityData> = RemoteQueryFunction<string, D>;

/** Loads a single entity's data, for its editor: a remote `query` with no argument. */
export type EntitySingleLoader<D extends EntityData = EntityData> = RemoteQueryFunction<void, D>;

/**
 * Saves an entity's data, as edited: a remote `command` taking it, `data` with the fields' values over it.
 * The editor asks for its queries to be refreshed with it (its `edit.load`'s, and its `list.load`'s for a list
 * entity): the command must refresh them, or they fail with a 400. With `refresh()`, or with `requested()` for
 * instances whose arguments it doesn't know:
 *
 *   export const saveMessage = command(schema, async (message) => {
 *     await update(message);
 *     await Promise.all([getMessage(message.id).refresh(), getMessages().refresh()]);
 *   });
 */
export type EntitySaveCommand<D extends EntityData = EntityData> = RemoteCommand<D, unknown>;

/**
 * Deletes one of a list entity's items: a remote `command` taking its data, as loaded. The editor asks for the
 * list's query to be refreshed with it: the command must refresh it, or it fails with a 400:
 *
 *   export const deleteMessage = command(v.object({ id: v.string() }), async ({ id }) => {
 *     await remove(id);
 *     await getMessages().refresh();
 *   });
 */
export type EntityDeleteCommand<D extends EntityData = EntityData> = RemoteCommand<D, unknown>;

/** What an entity's editor is created with. */
export type EntityEditorOptions<D extends EntityData = EntityData> = {
  /** The entity whose data it edits. */
  entity: Entity;
  /** Whether `data` is yet to be saved for the first time. */
  isNew: boolean;
  /** The data it edits, from the entity's loader. */
  data: D;
  /** The query `data` comes from: refreshed with a save. */
  query: RemoteQuery<D>;
  /** Busy while it saves or deletes. */
  busy: Busy;
};

/** An entity's editor class: an `EntityEditor` subclass for its data. */
export type EntityOptionsEditor<D extends EntityData = EntityData, E extends EntityEditor<D> = EntityEditor<D>> = new (
  opts: OptionsInput<EntityEditorOptions<D>>,
) => E;

/** The props of a list entity's row component. */
export type EntityListItemProps<I extends EntityItem = EntityItem> = {
  /** The item it renders, from the list's loader. */
  item: I;
};

/** How a list entity's items are loaded and shown in the sidebar. */
export type EntityListOptions<I extends EntityItem = EntityItem> = {
  /** Its items, for the sidebar. */
  load: EntityListLoader<I>;
  /** Renders an item's row in the sidebar, inside its link; the item's `id` if left out. */
  component?: Component<EntityListItemProps<I>>;
};

/** How an entity's data is loaded and edited on its screen. */
export type EntityEditOptions<L, D extends EntityData = EntityData, E extends EntityEditor<D> = EntityEditor<D>> = {
  /** Its data, for its editor. */
  load: L;
  /** Edits the data on its screen: an `EntityEditor` subclass, such as `MessagesEdit`. */
  component: EntityOptionsEditor<D, E>;
  /** Saves the data, as edited. */
  save: EntitySaveCommand<D>;
};

type BaseEntityOptions = {
  /** Shown in the sidebar's tooltip and the screens' headers; its name in sentence case if left out. */
  label?: string;
  /** Sidebar icon. */
  icon: Component;
};

export type ListEntityOptions<
  I extends EntityItem = EntityItem,
  D extends EntityData = EntityData,
  E extends EntityEditor<D> = EntityEditor<D>,
> = BaseEntityOptions & {
  /** Its items in the sidebar. */
  list: EntityListOptions<I>;
  /** One item on its screen, loaded by its `id`. */
  edit: EntityEditOptions<EntityItemLoader<D>, D, E> & {
    /** Deletes the item; it can't be deleted if left out. */
    delete?: EntityDeleteCommand<D>;
  };
};

export type SingleEntityOptions<
  D extends EntityData = EntityData,
  E extends EntityEditor<D> = EntityEditor<D>,
> = BaseEntityOptions & {
  /** Its screen. */
  edit: EntityEditOptions<EntitySingleLoader<D>, D, E>;
};

/** Many items: a list of them in the sidebar and a screen for each. */
export type ListEntity<
  I extends EntityItem = EntityItem,
  D extends EntityData = EntityData,
  E extends EntityEditor<D> = EntityEditor<D>,
> = {
  kind: 'list';
  /** Its name in the admin's URLs. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & ListEntityOptions<I, D, E>;

/** One of a kind (an index page, overall settings, …): a single screen. */
export type SingleEntity<D extends EntityData = EntityData, E extends EntityEditor<D> = EntityEditor<D>> = {
  kind: 'single';
  /** Its name in the admin's URLs. */
  name: string;
  /** Its `label`, or its name in sentence case. */
  label: string;
} & SingleEntityOptions<D, E>;

export type Entity = ListEntity | SingleEntity;

/** An entity's `label`, or its name in sentence case (`site_settings` → `Site settings`). */
const labelFor = (name: string, label: string | undefined) => label ?? sentenceCase(name);

const builders = {
  // Typed by their own loaders and editor; only ever used with those loaders' data and that editor's component.
  // The editor is a type parameter so that its `component`, typed by `this`, is checked against the subclass:
  // against `EntityEditor<D>` itself it would have to take any editor, not just its own.
  list: <I extends EntityItem, D extends EntityData, E extends EntityEditor<D>>(
    name: string,
    opts: ListEntityOptions<I, D, E>,
  ): Entity => {
    const entity: ListEntity<I, D, E> = { kind: 'list', name, ...opts, label: labelFor(name, opts.label) };
    return entity as unknown as ListEntity;
  },
  single: <D extends EntityData, E extends EntityEditor<D>>(name: string, opts: SingleEntityOptions<D, E>): Entity => {
    const entity: SingleEntity<D, E> = { kind: 'single', name, ...opts, label: labelFor(name, opts.label) };
    return entity as unknown as SingleEntity;
  },
};

export type EntityBuilders = typeof builders;

/**
 * The admin's entities, in sidebar order. Default-export them from the app's `src/tiny/entities.ts`.
 * Their data comes from the app's own remote queries:
 *
 *   export default defineEntities(({ list, single }) => [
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
export const defineEntities = (cb: (builders: EntityBuilders) => Entity[]): Entity[] => {
  const entities = cb(builders);
  const seen = new Set<string>();
  for (const entity of entities) {
    if (seen.has(entity.name)) {
      throw new Error(`[tiny] Entity '${entity.name}' is defined more than once`);
    }
    seen.add(entity.name);
  }
  return entities;
};
