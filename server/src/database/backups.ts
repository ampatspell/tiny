// Copies of the database, made before it's migrated.
import type { Database } from 'better-sqlite3';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { toDigits } from '../utils.js';

/** How many backups are kept: the latest. */
const KEEP = 5;

/**
 * `<timestamp>-<random>.sqlite` (UTC, `YYYYMMDDHHMMSSmmm`), or a copy that was interrupted: no other file is ever
 * deleted.
 */
const BACKUP = /^\d{17}-[0-9a-f]{6}\.sqlite(\.partial)?$/;

/** The directory with the backups of the database in `directory`. */
const backupsDirectory = (directory: string) => {
  return path.join(directory, 'backups');
};

/** Deletes the backup `file`, and what a client that opened it may have left beside it. */
export const deleteBackup = (file: string) => {
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(`${file}${suffix}`, { force: true });
  }
};

/** Copies `sqlite`, as it is now, into the backups in `directory`. Resolves to the copy's path. */
export const createBackup = async (sqlite: Database, directory: string) => {
  const backups = backupsDirectory(directory);
  const timestamp = toDigits(new Date());
  // Random too, as another process may make one in the same millisecond
  const file = path.join(backups, `${timestamp}-${randomBytes(3).toString('hex')}.sqlite`);
  // Named as a backup only once it's whole
  const partial = `${file}.partial`;
  try {
    fs.mkdirSync(backups, { recursive: true });
    await sqlite.backup(partial);
    fs.renameSync(partial, file);
  } catch (error) {
    fs.rmSync(partial, { force: true });
    throw new Error(`[tiny] Backing up the database to ${file} failed`, { cause: error });
  }
  return file;
};

/** Deletes all but the latest backups in `directory`, `KEEP` of them. */
export const pruneBackups = (directory: string) => {
  const backups = backupsDirectory(directory);
  const names = fs.readdirSync(backups).filter((name) => BACKUP.test(name));
  for (const name of names.sort().slice(0, -KEEP)) {
    deleteBackup(path.join(backups, name));
  }
};
