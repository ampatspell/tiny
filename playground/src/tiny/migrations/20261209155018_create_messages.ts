import type { Kysely } from 'kysely';

/** The site's messages: a single row. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('messages')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('label', 'text', (column) => column.notNull())
    .addColumn('background_id', 'text', (column) => column.references('files.id').onDelete('set null'))
    .execute();
};
