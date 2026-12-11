import type { Kysely } from 'kysely';

/** The list: its items' table. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('list')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .execute();
};
