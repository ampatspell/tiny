import type { Kysely } from 'kysely';

/** The single: one row. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('single')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .execute();
};
