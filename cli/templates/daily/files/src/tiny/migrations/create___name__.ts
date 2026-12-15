import type { Kysely } from 'kysely';

/** The __name__: a photo a day, each numbered, dated and captioned. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('__name__')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('number', 'integer', (column) => column.notNull())
    .addColumn('date', 'text', (column) => column.notNull())
    .addColumn('caption', 'text', (column) => column.notNull())
    .addColumn('file_id', 'text', (column) => column.references('files.id').onDelete('set null'))
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('__name__').execute();
};
