import { sql, type Kysely } from 'kysely';
import { currentTimestamp } from '../sql.js';

/** Users who sign in with email and password. */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('users')
    // From `createId()`
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    // Unique regardless of case: `Ann@example.com` and `ann@example.com` are the same user
    .addColumn('email', 'text', (column) =>
      column
        .notNull()
        .unique()
        .modifyEnd(sql`collate nocase`),
    )
    // Optional: not everyone gives one
    .addColumn('full_name', 'text')
    /** The password's hash (with its algorithm and salt), never the password itself. */
    .addColumn('password_hash', 'text', (column) => column.notNull())
    // `visitor` and `admin` by default, and those the app adds (`defineRoles()`): checked by the users service, not
    // here, so an app can add some
    .addColumn('role', 'text', (column) => column.notNull().defaultTo('visitor'))
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .execute();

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
  await db.schema.dropTable('users').execute();
};
