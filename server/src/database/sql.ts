// SQL helpers, for queries and migrations alike.
import { sql, type Kysely, type RawBuilder } from 'kysely';
import type { DatabaseService } from './index.js';
import type { DB } from './schema.js';

/** SQLite's `current_timestamp` (UTC `YYYY-MM-DD HH:MM:SS`), e.g. to set `updatedAt`. */
export const currentTimestamp = () => {
  return sql<string>`current_timestamp`;
};

/** The time that long ago, as `currentTimestamp()` is written, to compare with: `timestampAgo(7, 'days')`. */
export const timestampAgo = (amount: number, unit: 'minutes' | 'days') => {
  return sql<string>`datetime('now', ${`-${amount} ${unit}`})`;
};

/** A time as the database has it, in UTC: `2026-12-30 00:45:58`. */
export const toInstant = (timestamp: string) => {
  return Temporal.Instant.from(`${timestamp.replace(' ', 'T')}Z`);
};

/** `instant` as the database has it, in whole seconds: what's left of one is dropped, as SQLite does. */
export const toTimestamp = (instant: Temporal.Instant) => {
  return instant.toString({ smallestUnit: 'second' }).replace('T', ' ').replace('Z', '');
};

/** Now, as the database has it: what `currentTimestamp()` gives, but as a value, not as SQL. */
export const nowToTimestamp = () => {
  return toTimestamp(Temporal.Now.instant());
};

/** A query's parameter that logs leave out: the driver takes its value out of it as the query runs. */
export class Secret {
  // Private, so that it doesn't show in an object that's logged or made JSON either
  readonly #value: unknown;
  /** What logs show in place of the value, in angle brackets. */
  readonly label: string;

  constructor(value: unknown, label: string) {
    this.#value = value;
    this.label = label;
  }

  reveal() {
    return this.#value;
  }
}

/**
 * `value` for a query, such as in `values()`, `set()` or `where()`, that's logged as its `label`: `<token>` for
 * `secret(token, 'token')`. The query itself runs as with `value`.
 */
export const secret = <T>(value: T, label: string): RawBuilder<T> => {
  return sql<T>`${new Secret(value, label)}`;
};

/**
 * `database`'s Kysely, for the server's own tables, which are all its services use. An app's tables, `T`, extend them,
 * but Kysely's types are invariant: it doesn't take a `Kysely<T>` as a `Kysely<DB>` by itself.
 */
export const serverTablesOf = <T extends DB>(database: DatabaseService<T>) => {
  return database.db as unknown as Kysely<DB>;
};
