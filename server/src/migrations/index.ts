import type { Migration } from 'kysely/migration';
import * as users from './20261207233722_users.js';

/**
 * The server's own migrations, keyed by name: their file name, `<timestamp>_<description>`
 * (UTC, `YYYYMMDDHHMMSS`). Kysely runs migrations in name order, the app's included.
 */
export const migrations: Record<string, Migration> = {
  '20261207233722_users': users,
};
