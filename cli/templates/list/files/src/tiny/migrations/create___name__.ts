import type { Kysely } from 'kysely';

/** The __name__: its items' table. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('__name__')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .execute();
};
