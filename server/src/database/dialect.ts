// Kysely's SQLite dialect, with what migrations need, to run in a transaction, one process at a time, and `secret()`.
import {
  CompiledQuery,
  type AbortableOperationOptions,
  type DatabaseConnection,
  SqliteAdapter,
  SqliteDialect,
  type SqliteDialectConfig,
  SqliteDriver,
  type TransactionSettings,
} from 'kysely';
import { Secret } from './sql.js';

/** Kysely leaves this off for SQLite, though SQLite can roll back `create table` and the like. */
class TransactionalAdapter extends SqliteAdapter {
  override get supportsTransactionalDdl() {
    return true;
  }
}

/** `query` with the values of its `secret()`s. Kysely logs the query it's given, which still has them hidden. */
const revealSecrets = (query: CompiledQuery): CompiledQuery => {
  const parameters = query.parameters.map((parameter) => {
    return parameter instanceof Secret ? parameter.reveal() : parameter;
  });
  return { ...query, parameters };
};

/** `connection`, which runs queries with their secrets revealed. */
const createRevealingConnection = (connection: DatabaseConnection): DatabaseConnection => {
  const executeQuery: DatabaseConnection['executeQuery'] = (query, options) => {
    return connection.executeQuery(revealSecrets(query), options);
  };
  const streamQuery: DatabaseConnection['streamQuery'] = (query, chunkSize, options) => {
    return connection.streamQuery(revealSecrets(query), chunkSize, options);
  };
  return { executeQuery, streamQuery };
};

/**
 * Starts a `read write` transaction (`setAccessMode()`) with the write lock, others as Kysely does, and runs queries
 * that have a `secret()`.
 */
class TinySqliteDriver extends SqliteDriver {
  // One, as Kysely's driver has: Kysely adds its logging to each connection it hasn't seen
  #connection: DatabaseConnection | undefined;

  override async init(options?: AbortableOperationOptions) {
    await super.init(options);
    this.#connection = createRevealingConnection(await super.acquireConnection());
  }

  override async acquireConnection() {
    return this.#connection ?? (await super.acquireConnection());
  }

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
    return new TinySqliteDriver(this.#config);
  }
}
