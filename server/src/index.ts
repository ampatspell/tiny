// Server-side core of tiny: database (Kysely), files, users, …
import { openDatabase, type DatabaseService, type DB, type Migration } from './database/index.js';
import { createFiles, type FileThumbnails, type FilesService } from './files/index.js';
import { resolveLogging, type LoggingOption } from './log.js';
import { createUsers, type UsersService } from './users/index.js';

export {
  addMigration,
  createDatabase,
  databaseFile,
  generateServerTypes,
  openDatabase,
  serverTables,
  type DatabaseOptions,
  type DatabaseService,
  type DB,
  type GenerateTypesOptions,
  type Migration,
} from './database/index.js';
export {
  createFiles,
  filesDirectory,
  ORIGINAL,
  type FileThumbnail,
  type FileThumbnails,
  type FileVariant,
  type FilesOptions,
  type FilesService,
  type OpenedVariant,
  type StoredFile,
  type StoredVariant,
} from './files/index.js';
export { createId } from './id.js';
export type { Logging, LoggingOption } from './log.js';
// Kysely's types for an app's queries, e.g. a `where` callback: `(eb: ExpressionBuilder<DB, 'table'>) => OperandExpression<SqlBool>`
export type { ExpressionBuilder, OperandExpression, SqlBool } from 'kysely';
export {
  createUsers,
  EmailTakenError,
  hashPassword,
  verifyPassword,
  type AddUserOptions,
  type UpdateUserOptions,
  type User,
  type UsersService,
} from './users/index.js';

export interface TinyServerOptions {
  /** Absolute path of the directory with the database and files (e.g. `<app>/.local`). */
  directory: string;
  /** The app's migrations, keyed by name. Run together with the server's own. */
  migrations: Record<string, Migration>;
  /** Thumbnails made of each image saved, keyed by variant name. @default {} */
  thumbnails?: FileThumbnails;
  /** Reports each migration run. @default console.log */
  log?: (message: string) => void;
  /**
   * Logs the database's queries and the files' operations as they happen, for development: `true` for both, or
   * `{ database, files }` for some. @default false
   */
  logging?: LoggingOption;
}

/** `T`: the database's tables' types, the server's (`DB`) or an app's that extend them. */
export interface TinyServer<T extends DB = DB> {
  /** The database (`database.db` is Kysely), migrated. */
  database: DatabaseService<T>;
  /** Files. */
  files: FilesService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
}

/**
 * Opens the database in `directory` (creating it if needed) and runs all pending migrations.
 * Rejects if a migration fails.
 */
export async function createTinyServer<T extends DB = DB>(options: TinyServerOptions): Promise<TinyServer<T>> {
  const logging = resolveLogging(options.logging);
  const database = await openDatabase<T>({ ...options, logging: logging.database });
  const files = createFiles(database, { ...options, logging: logging.files });
  // In the background: starting up doesn't wait for it, and a failure is only logged
  files.sweep().then(
    (swept) => {
      if (swept.length > 0) {
        console.log(`[tiny] Swept ${swept.length} unused file folder(s)`);
      }
    },
    (error: unknown) => {
      console.error('[tiny] Sweeping unused file folders failed', error);
    },
  );
  return {
    database,
    files,
    users: createUsers(database),
  };
}
