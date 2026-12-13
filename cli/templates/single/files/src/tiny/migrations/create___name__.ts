import type { Kysely } from 'kysely';

/** The __name__: one row. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('__name__')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .execute();
};
