// The database: Kysely over better-sqlite3, its migrations (the server's own and the app's),
// scaffolding new migrations, and generating Kysely types from the migrated schema.
import SQLite from 'better-sqlite3';
import dedent from 'dedent';
import {
  CamelCasePlugin,
  Kysely,
  type LogEvent,
  ParseJSONResultsPlugin,
  SafeNullComparisonPlugin,
  SqliteDialect,
  sql,
} from 'kysely';
import { Migrator, type Migration } from 'kysely/migration';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { createLog, createQueryLogger } from '../log.js';
import { migrations as serverMigrations } from './migrations/index.js';
import type { DB } from './schema.js';

export type { Migration };
export type * from './schema.js';
export { serverMigrations };
export { currentTimestamp } from './sql.js';

/** Kysely's own tables (migration bookkeeping), left out of generated types. */
const KYSELY_TABLES = ['kysely_migration', 'kysely_migration_lock'];

/** The database file in `directory`. */
export const databaseFile = (directory: string) => {
  return path.join(directory, 'database.sqlite');
};

export type DatabaseOptions = {
  /**
   * Absolute path of the directory with the database file (e.g. `<app>/.tiny`); created if
   * needed. Omit for an in-memory database.
   */
  directory?: string;
  /** The app's migrations, keyed by name. Run together with the server's own. @default {} */
  migrations?: Record<string, Migration>;
  /**
   * Logs each query: its SQL with its parameters, how long it took, and its error if it failed. Not those of
   * `migrate()`, which reports the migrations run instead. @default false
   */
  logging?: boolean;
};

export type GenerateTypesOptions = {
  /** Tables to leave out (besides Kysely's own). */
  exclude?: string[];
  /**
   * Module whose `DB` the generated `DB` extends (`import type { DB as Base } from …`), for
   * types of only some tables on top of others'.
   */
  extends?: string;
};

/** Opens the database service, without migrating: see `openDatabase()`. */
export const createDatabase = <T extends DB = DB>(options: DatabaseOptions = {}) => {
  if (options.directory) {
    fs.mkdirSync(options.directory, { recursive: true });
  }
  const file = options.directory ? databaseFile(options.directory) : ':memory:';
  const migrations = { ...serverMigrations, ...options.migrations };
  // Set inside `quietly()`: Kysely logs a query in the context it was run in
  const quiet = new AsyncLocalStorage<true>();
  const logQuery = createQueryLogger(createLog('db', 'cyan', true));
  const logQueries = (event: LogEvent) => {
    if (!quiet.getStore()) {
      logQuery(event);
    }
  };
  const quietly = <R>(fn: () => Promise<R>) => {
    return quiet.run(true, fn);
  };
  const sqlite = new SQLite(file);
  // Readers don't block the writer and vice versa (`memory` for an in-memory database)
  sqlite.pragma('journal_mode = WAL');
  // Safe with WAL: a power loss may lose the last commits, never corrupt the database
  sqlite.pragma('synchronous = NORMAL');
  // Off by default in SQLite
  sqlite.pragma('foreign_keys = ON');
  // Wait for a lock held by another connection (e.g. the CLI) instead of failing at once
  sqlite.pragma('busy_timeout = 5000');
  // Temporary tables and indices in memory
  sqlite.pragma('temp_store = MEMORY');
  const db = new Kysely<T>({
    dialect: new SqliteDialect({ database: sqlite }),
    plugins: [new CamelCasePlugin(), new ParseJSONResultsPlugin(), new SafeNullComparisonPlugin()],
    ...(options.logging && { log: logQueries }),
  });
  // Unordered: a server migration released after an app migration has run may still be named before it
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => migrations },
    allowUnorderedMigrations: true,
  });

  const migrate = async () => {
    // It reports the migrations run, not their queries
    const { error, results = [] } = await quietly(() => {
      return migrator.migrateToLatest();
    });
    if (error) {
      const failed = results.find((result) => result.status === 'Error');
      throw new Error(`[tiny] Migration ${failed ? `"${failed.migrationName}" ` : ''}failed`, { cause: error });
    }
    return results.map((result) => result.migrationName);
  };

  const tables = async () => {
    const tables = await db.introspection.getTables();
    return tables.map((table) => table.name).filter((name) => !KYSELY_TABLES.includes(name));
  };

  const generateTypes = async (options: GenerateTypesOptions = {}) => {
    // Only loaded when generating: not needed to run the server
    const { generate, Logger, SqliteDialect: CodegenDialect } = await import('kysely-codegen');
    const exclude = [...KYSELY_TABLES, ...(options.exclude ?? [])];
    let code = await generate({
      // Matches `CamelCasePlugin`: results have `createdAt`, not `created_at`
      camelCase: true,
      db,
      dialect: new CodegenDialect(),
      excludePattern: `{${exclude.join(',')}}`,
      logger: new Logger('silent'),
      // Only returned: by default it's also written to `./node_modules/kysely-codegen/dist/db.d.ts`, which then
      // shadows the package for a workspace that has no `node_modules/kysely-codegen` of its own
      outFile: null,
      typeOnlyImports: true,
    });
    if (options.extends) {
      if (!/^export interface DB \{/m.test(code)) {
        throw new Error('[tiny] Unexpected kysely-codegen output');
      }
      code = code
        // after the "generated by kysely-codegen" comment
        .replace(/^ \*\/\n/m, `$&\nimport type { DB as Base } from '${options.extends}';\n`)
        .replace(/^export interface DB \{\}$/m, 'export type DB = Base;')
        .replace(/^export interface DB \{/m, 'export interface DB extends Base {');
    }
    return code;
  };

  const isUniqueViolation = (error: unknown) => {
    // better-sqlite3's `SqliteError`
    return (error as { code?: unknown } | undefined)?.code === 'SQLITE_CONSTRAINT_UNIQUE';
  };

  const close = async () => {
    // Refreshes query planner statistics where they have gone stale; cheap
    await sql`PRAGMA optimize`.execute(db);
    await db.destroy();
  };

  return {
    /** The database file, or `:memory:`. */
    file,
    /** All migrations, the server's own and the app's, keyed by name. */
    migrations,
    /** Kysely over the database, typed with `T`. */
    db,
    /** Runs `migrations` against `db`. */
    migrator,

    /**
     * Runs pending migrations, in name order. Resolves to the names of those run; rejects
     * naming the one that failed (those before it stay run).
     */
    migrate,

    /** Names of the tables, without Kysely's own. */
    tables,

    /** Kysely types (`DB` and an interface per table) for the tables as they are now. */
    generateTypes,

    /**
     * Runs `fn` with its queries not logged (`logging`): those of the server's own housekeeping, e.g. deleting unused
     * files. Queries run meanwhile outside `fn` (e.g. other requests') still are.
     */
    quietly,

    /** Whether `error` is a unique constraint failing (e.g. inserting a duplicate). */
    isUniqueViolation,

    /** Closes the database. */
    close,
  };
};

/**
 * The database: Kysely and its migrations. `T` is its tables' types: the server's (`DB`), or an
 * app's that extend them (`tiny types`).
 */
export type DatabaseService<T extends DB = DB> = ReturnType<typeof createDatabase<T>>;

/** Opens the database and runs pending migrations; closes it again if one fails. */
export const openDatabase = async <T extends DB = DB>(
  options: DatabaseOptions & { log?: (message: string) => void } = {},
) => {
  const database = createDatabase<T>(options);
  try {
    const log = options.log ?? console.log;
    for (const name of await database.migrate()) {
      log(`[tiny] migrated ${name}`);
    }
  } catch (error) {
    await database.close();
    throw error;
  }
  return database;
};

/** Names of the server's own tables, from an in-memory database with only its migrations. */
export const serverTables = async () => {
  const database = await openDatabase({ log: () => {} });
  try {
    return await database.tables();
  } finally {
    await database.close();
  }
};

/** Kysely types for the server's own tables: what `schema.ts` has (`npm run types`). */
export const generateServerTypes = async () => {
  const database = await openDatabase({ log: () => {} });
  try {
    return await database.generateTypes();
  } finally {
    await database.close();
  }
};

/**
 * Adds a migration to `directory`: `<timestamp>_<description>.ts` (UTC `YYYYMMDDHHMMSS`, so
 * it sorts after those before it), with `description` as a slug (`Create posts!` →
 * `create_posts`). Its `up` throws until written: a running dev server runs new migrations as
 * they appear, and an empty one would be recorded as done. Its `down`, which undoes `up`, throws
 * until written too. Returns the file's path.
 */
export const addMigration = (directory: string, description: string) => {
  const slug = description
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!slug) {
    throw new Error('[tiny] A migration needs a description');
  }

  const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const name = `${timestamp}_${slug}`;
  const file = path.join(directory, `${name}.ts`);
  fs.mkdirSync(directory, { recursive: true });
  const code = dedent`
    import type { Kysely } from 'kysely';

    export const up = async (db: Kysely<unknown>) => {
      // Write the migration, then remove the two lines below, e.g.
      // await db.schema.createTable('posts').addColumn('id', 'text', (column) => column.primaryKey().notNull()).execute();
      void db;
      throw new Error('Migration "${name}" is not written yet');
    };

    export const down = async (db: Kysely<unknown>) => {
      // Undo what \`up\` does, then remove the two lines below, e.g.
      // await db.schema.dropTable('posts').execute();
      void db;
      throw new Error('Migration "${name}" has no down yet');
    };
  `;
  fs.writeFileSync(file, `${code}\n`, { flag: 'wx' });
  return file;
};
