// What a database has, as backups and restores count it, read without the database service: it may be another
// instance's, not migrated yet.
import type { Database } from 'better-sqlite3';

/** Whether `sqlite` has the table `name`. */
export const hasTable = (sqlite: Database, name: string) => {
  return sqlite.prepare(`select 1 from sqlite_master where type = 'table' and name = ?`).get(name) !== undefined;
};

/** How many users `sqlite` has. */
export const countUsers = (sqlite: Database) => {
  if (!hasTable(sqlite, 'users')) {
    return 0;
  }
  return sqlite.prepare('select count(*) from users').pluck().get() as number;
};

/** The ids of the files `sqlite` has. */
export const fileIds = (sqlite: Database) => {
  if (!hasTable(sqlite, 'file_variants')) {
    return [];
  }
  const ids = sqlite.prepare(`select file_id from file_variants where variant = 'original' order by file_id`);
  return ids.pluck().all() as string[];
};
