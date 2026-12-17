import type { Migration } from 'kysely/migration';
import * as users from './20261207233722_users.js';
import * as files from './20261209182359_files.js';
import * as userSessions from './20261217085109_user_sessions.js';

/**
 * The server's own migrations, keyed by name: their file name, `<timestamp>_<description>`
 * (UTC, `YYYYMMDDHHMMSS`). Kysely runs migrations in name order, the app's included.
 */
export const migrations: Record<string, Migration> = {
  '20261207233722_users': users,
  '20261209182359_files': files,
  '20261217085109_user_sessions': userSessions,
};
