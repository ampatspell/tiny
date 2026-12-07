import type { Migration } from 'kysely/migration';

/**
 * The server's own migrations (users, files, …), keyed by name. Kysely runs migrations
 * in name order, the app's included.
 */
export const migrations: Record<string, Migration> = {};
