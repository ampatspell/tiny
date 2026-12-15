// Kysely's SQLite dialect, with migrations in a transaction.
import { SqliteAdapter, SqliteDialect } from 'kysely';

/** Kysely leaves this off for SQLite, though SQLite can roll back `create table` and the like. */
class TransactionalAdapter extends SqliteAdapter {
  override get supportsTransactionalDdl() {
    return true;
  }
}

/** Kysely's SQLite dialect, whose migrator runs migrations in a transaction: if one fails, none of them is applied. */
export class TransactionalSqliteDialect extends SqliteDialect {
  override createAdapter() {
    return new TransactionalAdapter();
  }
}
