// Only one backup or restore at a time, the app's and the `tiny` command's included.
import SQLite, { type Database } from 'better-sqlite3';
import path from 'node:path';

/**
 * What `withLock()` rejects with when another backup or restore is running.
 *
 * @internal
 */
export class LockedError extends Error {
  constructor() {
    super('[tiny] A backup or a restore is running already: try again once it has ended');
    this.name = 'LockedError';
  }
}

/**
 * Locks `directory`, and returns what unlocks it. Throws a `LockedError` if it's locked.
 *
 * The lock is SQLite's, on an empty database of its own: the system drops it with the process that has it, so a crash
 * leaves nothing locked.
 */
const lock = (directory: string) => {
  let sqlite: Database | undefined;
  try {
    sqlite = new SQLite(path.join(directory, 'backup.lock'), { timeout: 0 });
    sqlite.exec('begin exclusive');
  } catch (error) {
    sqlite?.close();
    if ((error as { code?: unknown }).code === 'SQLITE_BUSY') {
      throw new LockedError();
    }
    throw error;
  }
  return () => {
    sqlite.close();
  };
};

/**
 * Runs `fn` with `directory` locked: rejects with a `LockedError` if another backup or restore, of this process or
 * another, is running there.
 */
export const withLock = async <T>(directory: string, fn: () => Promise<T>) => {
  const unlock = lock(directory);
  try {
    return await fn();
  } finally {
    unlock();
  }
};
