import type { Entity, EntityRow } from '#lib/entities/define.js';
import { findEntity } from '#lib/entities/registry.js';
import { error } from '@sveltejs/kit';
import { getRequestEvent, query } from '$app/server';
import type { Kysely } from 'kysely';
import * as v from 'valibot';

/**
 * The database for entity tables, named at runtime. Only tables of configured entities are
 * ever queried: the name comes from `findEntity`, never straight from the request.
 */
type EntitiesDB = Kysely<Record<string, { id: string }>>;

const database = () => getRequestEvent().locals.database.db as unknown as EntitiesDB;

const entity = <K extends Entity['kind']>(name: string, kind: K) => {
  const entity = findEntity(name);
  if (entity?.kind !== kind) {
    error(404, 'Not found');
  }
  return entity as Extract<Entity, { kind: K }>;
};

/** The entity named in a URL, or 404: its table and kind (its icon and `title` stay on the client). */
export const getEntity = query(v.string(), async (name) => {
  const entity = findEntity(name);
  if (!entity) {
    error(404, 'Not found');
  }
  return { table: entity.table, kind: entity.kind };
});

/** A list entity's rows. */
export const getRows = query(v.string(), async (name) => {
  const { table } = entity(name, 'list');
  const rows = await database().selectFrom(table).selectAll().orderBy('id').execute();
  return rows as EntityRow[];
});

/** One of a list entity's rows. */
export const getRow = query(v.object({ entity: v.string(), id: v.string() }), async ({ entity: name, id }) => {
  const { table } = entity(name, 'list');
  const row = await database().selectFrom(table).selectAll().where('id', '=', id).executeTakeFirst();
  if (!row) {
    error(404, 'Not found');
  }
  return row as EntityRow;
});

/**
 * A single entity's row: the table's first. An empty table gets one from the entity's defaults,
 * with the table's name as its `id`: requests racing to insert it then insert only one.
 */
export const getSingle = query(v.string(), async (name) => {
  const { table, defaults } = entity(name, 'single');
  const db = database();
  const first = () => db.selectFrom(table).selectAll().limit(1).executeTakeFirst();
  let row = await first();
  if (!row) {
    await db
      .insertInto(table)
      .values({ ...defaults, id: table })
      .onConflict((conflict) => conflict.column('id').doNothing())
      .execute();
    row = await first();
  }
  return row as EntityRow;
});
