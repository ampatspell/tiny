import type { Kysely } from 'kysely';

export async function up(db: Kysely<unknown>) {
  await db.schema
    .createTable('messages')
    .addColumn('id', 'text', (col) => col.notNull().primaryKey())
    .addColumn('message', 'text', (col) => col.notNull())
    .execute();
}
