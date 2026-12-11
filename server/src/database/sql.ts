// SQL helpers, for queries and migrations alike.
import { sql } from 'kysely';

/** SQLite's `current_timestamp` (UTC `YYYY-MM-DD HH:MM:SS`), e.g. to set `updatedAt`. */
export const currentTimestamp = () => {
  return sql<string>`current_timestamp`;
};
