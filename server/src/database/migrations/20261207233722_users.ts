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
    /** The password's hash (with its algorithm and salt), never the password itself. */
    .addColumn('password_hash', 'text', (column) => column.notNull())
    // `visitor` and `admin` by default, and those the app adds (`defineRoles()`): checked by the users service, not
    // here, so an app can add some
    .addColumn('role', 'text', (column) => column.notNull().defaultTo('visitor'))
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('users').execute();
};
