// Server-side core of tiny: database (Kysely), auth, …
import SQLite from 'better-sqlite3';
import { Kysely, SqliteDialect } from 'kysely';
import { Migrator, type Migration } from 'kysely/migration';
import fs from 'node:fs';
import path from 'node:path';
import { migrations as serverMigrations } from './migrations/index.js';

export type { Migration };
export { createId } from './id.js';

/** The database file in `directory`. */
export function databaseFile(directory: string) {
  return path.join(directory, 'database.sqlite');
}

export interface TinyServerOptions {
  /** Absolute path of the directory with the database (e.g. `<app>/.local`). */
  directory: string;
  /** The app's migrations, keyed by name. Run together with the server's own. */
  migrations: Record<string, Migration>;
  /** Reports each migration run. @default console.log */
  log?: (message: string) => void;
}

export interface TinyServer {
  /** Absolute path of the directory with the database. */
  directory: string;
  /** All migrations, the server's own and the app's, keyed by name. */
  migrations: Record<string, Migration>;
  db: Kysely<unknown>;
  /** Runs `migrations` against `db`. */
  migrator: Migrator;
}

/**
 * Opens the database in `directory` (creating it if needed) and runs all pending migrations.
 * Rejects if a migration fails.
 */
export async function createTinyServer(options: TinyServerOptions): Promise<TinyServer> {
  const { directory } = options;
  const migrations = { ...serverMigrations, ...options.migrations };

  fs.mkdirSync(directory, { recursive: true });
  const db = new Kysely<unknown>({
    dialect: new SqliteDialect({ database: new SQLite(databaseFile(directory)) }),
  });

  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => migrations },
  });

  const { error, results = [] } = await migrator.migrateToLatest();
  if (error) {
    await db.destroy();
    const failed = results.find((result) => result.status === 'Error');
    throw new Error(`[tiny] Migration ${failed ? `"${failed.migrationName}" ` : ''}failed`, { cause: error });
  }
  const log = options.log ?? console.log;
  for (const result of results) log(`[tiny] migrated ${result.migrationName}`);

  return { directory, migrations, db, migrator };
}
