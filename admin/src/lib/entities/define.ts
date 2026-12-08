import type { TinyDB } from '#lib/server/index.js';
import type { Selectable } from 'kysely';
import type { Component } from 'svelte';

/** Tables of the app's database (its own and the server's) whose rows have a string `id`. */
export type EntityTable = {
  [K in keyof TinyDB & string]: Selectable<TinyDB[K]> extends { id: string } ? K : never;
}[keyof TinyDB & string];

/** A row of an entity's table, as selected. */
export type EntityRow<T extends EntityTable = EntityTable> = Selectable<TinyDB[T]>;

/** The props of an entity's edit component. */
export type EntityEditProps<T extends EntityTable = EntityTable> = {
  /** The row it edits. */
  row: EntityRow<T>;
};

type BaseEntityOptions<T extends EntityTable> = {
  /** Shown in the sidebar's tooltip and the screens' headers. */
  label: string;
  /** Sidebar icon. */
  icon: Component;
  /** Edits a row on its screen. */
  edit: Component<EntityEditProps<T>>;
};

export type ListEntityOptions<T extends EntityTable> = BaseEntityOptions<T> & {
  /** A row's title in the list and its screen's header; its `id` if left out. */
  title?: (row: EntityRow<T>) => string;
};

export type SingleEntityOptions<T extends EntityTable> = BaseEntityOptions<T> & {
  /** The values its row is inserted with when the table is empty (`id`: the table's name). */
  defaults: Omit<EntityRow<T>, 'id'>;
};

/** Many rows: a list of them in the sidebar and a screen for each. */
export type ListEntity<T extends EntityTable = EntityTable> = {
  kind: 'list';
  /** Its table; also its name in the admin's URLs. */
  table: T;
} & ListEntityOptions<T>;

/** One row (an index page, overall settings, …): a single screen. */
export type SingleEntity<T extends EntityTable = EntityTable> = {
  kind: 'single';
  /** Its table; also its name in the admin's URLs. */
  table: T;
} & SingleEntityOptions<T>;

export type Entity = ListEntity | SingleEntity;

const builders = {
  // Typed by their own table; only ever used with that table's rows
  list: <T extends EntityTable>(table: T, opts: ListEntityOptions<T>): Entity =>
    ({ kind: 'list', table, ...opts }) satisfies ListEntity<T> as unknown as ListEntity,
  single: <T extends EntityTable>(table: T, opts: SingleEntityOptions<T>): Entity =>
    ({ kind: 'single', table, ...opts }) satisfies SingleEntity<T> as unknown as SingleEntity,
};

export type EntityBuilders = typeof builders;

/**
 * The admin's entities, in sidebar order. Default-export them from the app's `src/tiny/entities.ts`:
 *
 *   export default defineEntities(({ list, single }) => [
 *     list('messages', { label: 'Messages', icon, edit: EditMessage, title: (row) => row.message }),
 *     single('settings', { label: 'Settings', icon, edit: EditSettings, defaults: { title: 'Untitled' } }),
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
