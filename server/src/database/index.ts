// The database: Kysely over better-sqlite3, its migrations (the server's own and the app's),
// scaffolding new migrations, and generating Kysely types from the migrated schema.
import SQLite from 'better-sqlite3';
import dedent from 'dedent';
import { CamelCasePlugin, Kysely, type LogEvent, ParseJSONResultsPlugin, SafeNullComparisonPlugin, sql } from 'kysely';
import { Migrator, type Migration } from 'kysely/migration';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { createLog, createQueryLogger, logLine } from '../log.js';
import { createBackup, deleteBackup, pruneBackups } from './backups.js';
import { TransactionalSqliteDialect } from './dialect.js';
import { migrations as serverMigrations } from './migrations/index.js';
import type { DB } from './schema.js';

export type { Migration };
export type * from './schema.js';
export { serverMigrations };
export { currentTimestamp, secret } from './sql.js';

/** Kysely's own tables (migration bookkeeping), left out of generated types. */
const KYSELY_TABLES = ['kysely_migration', 'kysely_migration_lock'];

/**
 * The database file in `directory`.
 *
 * @internal
 */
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

/** Whether `error` is a unique constraint or index failing, such as when inserting a duplicate. */
export const isUniqueViolation = (error: unknown) => {
  // better-sqlite3's `SqliteError`
  return (error as { code?: unknown } | undefined)?.code === 'SQLITE_CONSTRAINT_UNIQUE';
};

/**
 * The database service: Kysely and its migrations. `T` is its tables' types: the server's (`DB`), or an app's that
 * extend them (`tiny types`).
 */
export type DatabaseService<T extends DB = DB> = {
  /** The database file, or `:memory:`. */
  file: string;
  /** All migrations, the server's own and the app's, keyed by name. */
  migrations: Record<string, Migration>;
  /** Kysely over the database, typed with `T`. */
  db: Kysely<T>;
  /** Runs `migrations` against `db`, with foreign keys enforced: `migrate()` runs them without. */
  migrator: Migrator;
  /**
   * Runs pending migrations, in name order and in one transaction. Resolves to the names of those run; rejects
   * naming the one that failed, with none of them applied. Foreign keys aren't enforced meanwhile, but it also
   * rejects if the migrations leave rows that reference missing ones.
   */
  migrate: () => Promise<string[]>;
  /** Names of the migrations that have run, in name order: none if the database is new. */
  executedMigrations: () => string[];
  /** Names of the migrations `migrate()` would run, in name order. */
  pendingMigrations: () => string[];
  /**
   * Names of the migrations that have run but aren't in `migrations`: a newer build's, if this one was deployed
   * again after it, or those of files since renamed or deleted. `migrate()` leaves them alone.
   */
  unknownMigrations: () => string[];
  /** Name of the app's migration that ran last, the server's own aside; `undefined` if none has. */
  latestMigration: () => string | undefined;
  /**
   * Undoes `latestMigration()` with its `down`, as `migrate()` runs migrations: in a transaction, with foreign keys
   * not enforced. It's then pending again. Resolves to its name, or `undefined` if there's none; rejects, with
   * nothing undone, if it isn't in `migrations`, has no `down` or fails, or if it isn't `name`, when given.
   */
  rollback: (name?: string) => Promise<string | undefined>;
  /** Copies the database, as it is now, to `backups/<timestamp>-<random>.sqlite` in `directory`. Resolves to its path. */
  backup: () => Promise<string>;
  /** Copies the database, as it is now, to the file `target`, with no requests held up meanwhile. */
  copy: (target: string) => Promise<void>;
  /** Names of the tables, without Kysely's own. */
  tables: () => Promise<string[]>;
  /** Kysely types (`DB` and an interface per table) for the tables as they are now. */
  generateTypes: (options?: GenerateTypesOptions) => Promise<string>;
  /**
   * Runs `fn` with its queries not logged (`logging`): those of the server's own housekeeping, e.g. deleting unused
   * files. Queries run meanwhile outside `fn` (e.g. other requests') still are.
   */
  quietly: <R>(fn: () => Promise<R>) => Promise<R>;
  /**
   * Throws if the database's file can't be read, such as when it's damaged or gone. It only reads the start of it, so
   * it's quick, but damage further in passes. Never logged by `logging`.
   */
  check: () => void;
  /** Closes the database. */
  close: () => Promise<void>;
};

/** Opens the database service, without migrating it: `createTinyServer()` does both. */
export const createDatabase = <T extends DB = DB>(options: DatabaseOptions = {}): DatabaseService<T> => {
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
  try {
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
  } catch (error) {
    // A damaged file: an app that waits for `tiny restore` tries again each minute
    sqlite.close();
    throw error;
  }
  const db = new Kysely<T>({
    dialect: new TransactionalSqliteDialect({ database: sqlite }),
    plugins: [new CamelCasePlugin(), new ParseJSONResultsPlugin(), new SafeNullComparisonPlugin()],
    ...(options.logging && { log: logQueries }),
  });

  const executedMigrations = () => {
    const hasTable = sqlite.prepare(`select 1 from sqlite_master where name = 'kysely_migration'`).get();
    if (!hasTable) {
      return [];
    }
    return sqlite.prepare('select name from kysely_migration order by name').pluck().all() as string[];
  };

  const unknownMigrations = () => {
    return executedMigrations().filter((name) => !Object.hasOwn(migrations, name));
  };

  const pendingMigrations = () => {
    const executed = executedMigrations();
    return Object.keys(migrations)
      .filter((name) => !executed.includes(name))
      .sort();
  };

  // Kysely refuses to migrate if one that has run is missing: those unknown are added, for it to leave alone
  const getMigrations = async () => {
    const unknown = unknownMigrations().map((name): [string, Migration] => {
      const down = async () => {
        throw new Error(`[tiny] Migration "${name}" can't be undone: this build doesn't have it`);
      };
      return [name, { up: async () => {}, down }];
    });
    return { ...migrations, ...Object.fromEntries(unknown) };
  };

  // Unordered: a server migration released after an app migration has run may still be named before it
  const createMigrator = (db: Kysely<T>) => {
    return new Migrator({ db, provider: { getMigrations }, allowUnorderedMigrations: true });
  };
  const migrator = createMigrator(db);

  /** Rows that reference a row that doesn't exist, as `<table> → <referenced table>`. */
  const brokenReferences = () => {
    const rows = sqlite.pragma('foreign_key_check') as { table: string; parent: string }[];
    return rows.map(({ table, parent }) => `${table} → ${parent}`);
  };

  /**
   * Runs `fn` in a transaction, with foreign keys not enforced: it's rolled back if `fn` rejects, or leaves rows that
   * reference missing ones. Another process's has finished by then, so what has run is to be read in `fn`.
   */
  const inTransaction = <R>(fn: (transaction: Kysely<T>) => Promise<R>) => {
    const checked = async (transaction: Kysely<T>) => {
      // Some may be broken already, e.g. by editing the database in a client that doesn't enforce foreign keys
      const before = brokenReferences();
      const result = await fn(transaction);
      const after = brokenReferences();
      if (after.length > before.length) {
        const references = [...new Set(after)].join(', ');
        throw new Error(`[tiny] Not migrated: it would leave rows that reference missing ones (${references})`);
      }
      return result;
    };
    // The migrations run are reported, not their queries
    return quietly(() => {
      // Holds the only connection, so no other query runs while foreign keys are off
      return db.connection().execute(async (connection) => {
        // Enforced, dropping a table to rebuild it would delete the rows that reference it. Set here as SQLite
        // ignores it in a transaction
        sqlite.pragma('foreign_keys = OFF');
        try {
          return await connection.transaction().setAccessMode('read write').execute(checked);
        } finally {
          sqlite.pragma('foreign_keys = ON');
        }
      });
    });
  };

  const migrate = async () => {
    if (pendingMigrations().length === 0) {
      return [];
    }
    return await inTransaction(async (transaction) => {
      const { error, results = [] } = await createMigrator(transaction).migrateToLatest();
      if (error) {
        const failed = results.find((result) => result.status === 'Error');
        throw new Error(`[tiny] Migration ${failed ? `"${failed.migrationName}" ` : ''}failed`, { cause: error });
      }
      return results.map((result) => result.migrationName);
    });
  };

  const latestMigration = () => {
    if (executedMigrations().length === 0) {
      return;
    }
    const latest = sqlite.prepare('select name from kysely_migration order by timestamp desc, name desc');
    const names = latest.pluck().all() as string[];
    return names.find((name) => !Object.hasOwn(serverMigrations, name));
  };

  // Not the migrator's `migrateDown()`: it undoes the latest of all, which may be the server's, and passes over one
  // without a `down` in silence
  const rollback = async (name = latestMigration()) => {
    if (name === undefined) {
      return;
    }
    if (!Object.hasOwn(migrations, name)) {
      throw new Error(`[tiny] Can't roll back "${name}": the app doesn't have it, its file was renamed or deleted`);
    }
    const { down } = migrations[name];
    if (!down) {
      throw new Error(`[tiny] Can't roll back "${name}": it has no \`down\``);
    }
    await inTransaction(async (transaction) => {
      if (latestMigration() !== name) {
        throw new Error(`[tiny] Can't roll back "${name}": it's no longer the latest, as others were run or undone`);
      }
      try {
        await down(transaction);
      } catch (error) {
        throw new Error(`[tiny] Rolling back "${name}" failed`, { cause: error });
      }
      sqlite.prepare('delete from kysely_migration where name = ?').run(name);
    });
    return name;
  };

  const backup = async () => {
    if (options.directory === undefined) {
      throw new Error('[tiny] An in-memory database has no directory to back up to');
    }
    return await createBackup(sqlite, options.directory);
  };

  const copy = async (target: string) => {
    await sqlite.backup(target);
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

  const check = () => {
    if (options.directory === undefined) {
      return;
    }
    // A connection of its own, as the open one answers from its cache, however damaged the file is by now
    const connection = new SQLite(file, { readonly: true, fileMustExist: true });
    try {
      // Not `select 1`, which never reads the file
      connection.prepare('select 1 from sqlite_master limit 1').get();
    } finally {
      connection.close();
    }
  };

  const close = async () => {
    // Refreshes query planner statistics where they have gone stale; cheap
    await quietly(() => sql`PRAGMA optimize`.execute(db));
    await db.destroy();
  };

  return {
    file,
    migrations,
    db,
    migrator,
    migrate,
    executedMigrations,
    pendingMigrations,
    unknownMigrations,
    latestMigration,
    rollback,
    backup,
    copy,
    tables,
    generateTypes,
    quietly,
    check,
    close,
  };
};

/**
 * Options of what opens a database and changes its tables: a `DatabaseOptions`, and where it logs what it did.
 *
 * @internal
 */
export type MigrateOptions = DatabaseOptions & {
  /** How many backups are kept: the latest. @default 5 */
  keepBackups?: number;
  /** Logs a line. @default `console.log`, after the time once a server is made */
  log?: (message: string) => void;
};

/**
 * Backs the database up, then runs `fn`, which changes its tables: if the backup fails, `fn` isn't run. An in-memory
 * database, without a `directory`, isn't backed up. The backup is kept if `fn` changed anything: if `isChanged`, given
 * what it resolved to, says so.
 */
const withBackup = async <R>(
  database: Pick<DatabaseService, 'backup'>,
  { directory, keepBackups, log = logLine }: MigrateOptions,
  fn: () => Promise<R>,
  isChanged: (result: R) => boolean = () => true,
) => {
  if (directory === undefined) {
    return await fn();
  }
  const backup = await database.backup();
  const result = await fn().catch((error: unknown) => {
    // Nothing was applied, so it's a copy of the database as it still is. Kept, those of an app that restarts until
    // its migration is fixed would push out the older ones
    deleteBackup(backup);
    throw error;
  });
  if (!isChanged(result)) {
    // Another process has run the migrations meanwhile, with a backup of its own
    deleteBackup(backup);
    return result;
  }
  log(`[tiny] backed up the database to ${backup} first`);
  pruneBackups(directory, keepBackups);
  return result;
};

/**
 * Opens the database and runs pending migrations; closes it again if one fails. Logs the migrations run, and those
 * that have run but aren't in `migrations`. A database in a `directory` is backed up before it's migrated, unless it's
 * new: if the backup fails, it isn't migrated.
 *
 * @internal
 */
export const openDatabase = async <T extends DB = DB>(options: MigrateOptions = {}): Promise<DatabaseService<T>> => {
  const { log = logLine } = options;
  const database = createDatabase<T>(options);

  const migrate = async () => {
    const isNew = database.executedMigrations().length === 0;
    if (isNew || database.pendingMigrations().length === 0) {
      return await database.migrate();
    }
    return await withBackup(database, options, database.migrate, (migrated) => migrated.length > 0);
  };

  try {
    for (const name of database.unknownMigrations()) {
      const reason = 'it is from a newer build, or its file was renamed or deleted';
      log(`[tiny] migration ${name} has run, but isn't in this build: ${reason}`);
    }
    for (const name of await migrate()) {
      log(`[tiny] migrated ${name}`);
    }
  } catch (error) {
    await database.close();
    throw error;
  }
  return database;
};

/**
 * Options of `rollbackDatabase()`.
 *
 * @internal
 */
export type RollbackOptions = MigrateOptions & {
  directory: string;
  /** Called with the migration's name before anything is changed: if it rejects, nothing is. */
  confirm?: (name: string) => Promise<void>;
};

/**
 * Undoes the app's latest migration (`rollback()`) in the database in `directory`, backing it up first, without running
 * those pending. Resolves to the migration's name, or `undefined` if there's none to undo.
 *
 * @internal
 */
export const rollbackDatabase = async (options: RollbackOptions) => {
  // Opening it would create it
  if (!fs.existsSync(databaseFile(options.directory))) {
    return;
  }
  const database = createDatabase(options);
  try {
    const name = database.latestMigration();
    if (name === undefined) {
      return;
    }
    await options.confirm?.(name);
    return await withBackup(database, options, () => database.rollback(name));
  } finally {
    await database.close();
  }
};

/**
 * Names of the server's own tables, from an in-memory database with only its migrations.
 *
 * @internal
 */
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
 *
 * @internal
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
