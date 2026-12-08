// Server-side core of tiny: database (Kysely), users, …
import { openDatabase, type DatabaseService, type Migration } from './database/index.js';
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
export { createId } from './id.js';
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
  /** Absolute path of the directory with the database (e.g. `<app>/.local`). */
  directory: string;
  /** The app's migrations, keyed by name. Run together with the server's own. */
  migrations: Record<string, Migration>;
  /** Reports each migration run. @default console.log */
  log?: (message: string) => void;
}

export interface TinyServer {
  /** The database (`database.db` is Kysely), migrated. */
  database: DatabaseService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
}

/**
 * Opens the database in `directory` (creating it if needed) and runs all pending migrations.
 * Rejects if a migration fails.
 */
export async function createTinyServer(options: TinyServerOptions): Promise<TinyServer> {
  const database = await openDatabase(options);
  return { database, users: createUsers(database) };
}
