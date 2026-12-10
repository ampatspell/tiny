// Server-side core of tiny: database (Kysely), files, users, …
import { readFileSync } from 'node:fs';
import { openDatabase, type DatabaseService, type DB, type Migration } from './database/index.js';
import { createFiles, type FileThumbnails, type FilesService } from './files/index.js';
import { resolveLogging, type LoggingOption } from './log.js';
import { repeat } from './repeat.js';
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
  type FileKey,
  type FileThumbnails,
  type FileVariant,
  type FilesOptions,
  type FilesService,
  type OpenedVariant,
  type StoredFile,
  type StoredVariant,
  type WithFile,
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
  /** Absolute path of the directory with the database and files (e.g. `<app>/.tiny`). */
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

/** This package's version, from its `package.json` (next to `dist`). */
function readVersion(): string {
  const contents = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  return (JSON.parse(contents) as { version: string }).version;
}

/** How often files nothing has, and folders with no file, are deleted. */
const TIDY_EVERY_MINUTES = 60;

/** Deletes the files nothing has, then the folders with no file; logs what it deleted, or that it failed. */
async function tidyFiles(files: FilesService) {
  try {
    const collected = await files.collect();
    const swept = await files.sweep();
    if (collected.length > 0) {
      console.log(`[tiny] Deleted ${collected.length} unused file(s)`);
    }
    if (swept.length > 0) {
      console.log(`[tiny] Swept ${swept.length} unused file folder(s)`);
    }
  } catch (error) {
    console.error('[tiny] Deleting unused files failed', error);
  }
}

/**
 * Opens the database in `directory` (creating it if needed) and runs all pending migrations.
 * Rejects if a migration fails.
 */
export async function createTinyServer<T extends DB = DB>(options: TinyServerOptions): Promise<TinyServer<T>> {
  console.log(`Tiny v${readVersion()}`);
  const logging = resolveLogging(options.logging);
  const database = await openDatabase<T>({ ...options, logging: logging.database });
  const files = createFiles(database, { ...options, logging: logging.files });
  // Now and an hour after each run ends: starting up doesn't wait for it, and a failure is only logged
  repeat(() => tidyFiles(files), TIDY_EVERY_MINUTES);
  return {
    database,
    files,
    users: createUsers(database),
  };
}
