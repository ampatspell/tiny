// SQL helpers, for queries and migrations alike.
import { sql, type Kysely } from 'kysely';
import type { DatabaseService } from './index.js';
import type { DB } from './schema.js';

/** SQLite's `current_timestamp` (UTC `YYYY-MM-DD HH:MM:SS`), e.g. to set `updatedAt`. */
export const currentTimestamp = () => {
  return sql<string>`current_timestamp`;
};

/**
 * `database`'s Kysely, for the server's own tables, which are all its services use. An app's tables, `T`, extend them,
 * but Kysely's types are invariant: it doesn't take a `Kysely<T>` as a `Kysely<DB>` by itself.
 */
export const serverTablesOf = <T extends DB>(database: DatabaseService<T>) => {
  return database.db as unknown as Kysely<DB>;
};
