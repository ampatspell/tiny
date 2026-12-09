import type { Busy } from '#lib/busy.svelte.js';
import type { TinyDB } from '#lib/server/index.js';
import type { OptionsInput } from '#lib/utils/options.svelte.js';
import type { Selectable } from 'kysely';
import type { Component } from 'svelte';
import type { EntityEditor } from './editor.svelte';

/** Tables of the app's database (its own and the server's) whose rows have a string `id`. */
export type EntityTable = {
  [K in keyof TinyDB & string]: Selectable<TinyDB[K]> extends { id: string } ? K : never;
}[keyof TinyDB & string];

/** A row of an entity's table, as selected. */
export type EntityRow<T extends EntityTable = EntityTable> = Selectable<TinyDB[T]>;

/** What an entity's editor is created with. */
export type EntityEditorOptions<T extends EntityTable = EntityTable> = {
  /** The entity whose row it edits. */
  entity: Entity;
  /** Whether `data` is a row yet to be inserted. */
  isNew: boolean;
  /** The row it edits. */
  data: EntityRow<T>;
  /** Busy while it saves or deletes the row. */
  busy: Busy;
};

/** An entity's editor class: an `EntityEditor` subclass for its table. */
export type EntityOptionsEditor<
  T extends EntityTable = EntityTable,
  E extends EntityEditor<T> = EntityEditor<T>,
> = new (opts: OptionsInput<EntityEditorOptions<T>>) => E;

type BaseEntityOptions<T extends EntityTable, E extends EntityEditor<T>> = {
  /** Shown in the sidebar's tooltip and the screens' headers. */
  label: string;
  /** Sidebar icon. */
  icon: Component;
  /** Edits a row on its screen: an `EntityEditor` subclass, such as `MessagesEdit`. */
  editor: EntityOptionsEditor<T, E>;
};

export type ListEntityOptions<T extends EntityTable, E extends EntityEditor<T> = EntityEditor<T>> = BaseEntityOptions<
  T,
  E
> & {
  /** A row's title in the list and its screen's header; its `id` if left out. */
  title?: (row: EntityRow<T>) => string;
};

export type SingleEntityOptions<T extends EntityTable, E extends EntityEditor<T> = EntityEditor<T>> = BaseEntityOptions<
  T,
  E
> & {
  /** The values its row is inserted with when the table is empty (`id`: the table's name). */
  defaults: Omit<EntityRow<T>, 'id'>;
};

/** Many rows: a list of them in the sidebar and a screen for each. */
export type ListEntity<T extends EntityTable = EntityTable, E extends EntityEditor<T> = EntityEditor<T>> = {
  kind: 'list';
  /** Its table; also its name in the admin's URLs. */
  table: T;
} & ListEntityOptions<T, E>;

/** One row (an index page, overall settings, …): a single screen. */
export type SingleEntity<T extends EntityTable = EntityTable, E extends EntityEditor<T> = EntityEditor<T>> = {
  kind: 'single';
  /** Its table; also its name in the admin's URLs. */
  table: T;
} & SingleEntityOptions<T, E>;

export type Entity = ListEntity | SingleEntity;

const builders = {
  // Typed by their own table and editor; only ever used with that table's rows and that editor's component.
  // The editor is a type parameter so that its `component`, typed by `this`, is checked against the subclass:
  // against `EntityEditor<T>` itself it would have to take any editor, not just its own.
  list: <T extends EntityTable, E extends EntityEditor<T>>(table: T, opts: ListEntityOptions<T, E>): Entity =>
    ({ kind: 'list', table, ...opts }) satisfies ListEntity<T, E> as unknown as ListEntity,
  single: <T extends EntityTable, E extends EntityEditor<T>>(table: T, opts: SingleEntityOptions<T, E>): Entity =>
    ({ kind: 'single', table, ...opts }) satisfies SingleEntity<T, E> as unknown as SingleEntity,
};

export type EntityBuilders = typeof builders;

/**
 * The admin's entities, in sidebar order. Default-export them from the app's `src/tiny/entities.ts`:
 *
 *   export default defineEntities(({ list, single }) => [
 *     list('messages', { label: 'Messages', icon, editor: MessagesEdit, title: (row) => row.message }),
 *     single('settings', { label: 'Settings', icon, editor: SettingsEdit, defaults: { title: 'Untitled' } }),
 *   ]);
 */
export const defineEntities = (cb: (builders: EntityBuilders) => Entity[]): Entity[] => {
  const entities = cb(builders);
  const seen = new Set<string>();
  for (const entity of entities) {
    if (seen.has(entity.table)) {
      throw new Error(`[tiny] Entity '${entity.table}' is defined more than once`);
    }
    seen.add(entity.table);
  }
  return entities;
};
