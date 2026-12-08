import type { Kysely } from 'kysely';

/** Overall site settings: a single row. */
export async function up(db: Kysely<unknown>) {
  await db.schema
    .createTable('settings')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('title', 'text', (column) => column.notNull())
    .execute();
}
