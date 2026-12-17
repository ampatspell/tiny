import type { Kysely } from 'kysely';

/** The site's message: a single row. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('message')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('label', 'text', (column) => column.notNull())
    .addColumn('text_color', 'text', (column) => column.notNull().defaultTo('#000000'))
    .addColumn('background_id', 'text', (column) => column.references('files.id').onDelete('set null'))
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('message').execute();
};
