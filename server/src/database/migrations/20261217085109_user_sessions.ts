import type { Kysely } from 'kysely';
import { currentTimestamp } from '../sql.js';

/** Who is signed in, where: a row per sign-in, until it's signed out. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('user_sessions')
    // From `createId()`: the token's `jti`
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    // Deleting a user ends their sessions
    .addColumn('user_id', 'text', (column) => column.notNull().references('users.id').onDelete('cascade'))
    // When its token stops being valid: the row is only deleted some time after
    .addColumn('expires_at', 'text', (column) => column.notNull())
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .execute();
  await db.schema.createIndex('user_sessions_user_id').on('user_sessions').column('user_id').execute();
  await db.schema.createIndex('user_sessions_expires_at').on('user_sessions').column('expires_at').execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('user_sessions').execute();
};
