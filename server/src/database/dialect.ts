// Kysely's SQLite dialect, with what migrations need: to run in a transaction, one process at a time.
import {
  CompiledQuery,
  type DatabaseConnection,
  SqliteAdapter,
  SqliteDialect,
  type SqliteDialectConfig,
  SqliteDriver,
  type TransactionSettings,
} from 'kysely';

/** Kysely leaves this off for SQLite, though SQLite can roll back `create table` and the like. */
class TransactionalAdapter extends SqliteAdapter {
  override get supportsTransactionalDdl() {
    return true;
  }
}

/** Starts a `read write` transaction (`setAccessMode()`) with the write lock, others as Kysely does. */
class LockingDriver extends SqliteDriver {
  override async beginTransaction(connection: DatabaseConnection, settings?: TransactionSettings) {
    if (settings?.accessMode === 'read write') {
      // Waits for another process to finish writing (`busy_timeout`). A plain `begin` takes the lock at the first
      // write, and fails at once if another process has written since the first read
      await connection.executeQuery(CompiledQuery.raw('begin immediate'));
      return;
    }
    await super.beginTransaction(connection);
  }
}

/**
 * Kysely's SQLite dialect, whose migrator runs migrations in a transaction: if one fails, none of them is applied. A
 * transaction with `setAccessMode('read write')` has the write lock from the start.
 */
export class TransactionalSqliteDialect extends SqliteDialect {
  readonly #config: SqliteDialectConfig;

  constructor(config: SqliteDialectConfig) {
    super(config);
    this.#config = config;
  }

  override createAdapter() {
    return new TransactionalAdapter();
  }

  override createDriver() {
    return new LockingDriver(this.#config);
  }
}
