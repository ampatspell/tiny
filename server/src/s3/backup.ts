// Backing the app's data up to its folder in a bucket: a copy of the database, and the files it has that aren't there.
import SQLite from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { databaseFile } from '../database/index.js';
import { filesDirectory, ORIGINAL } from '../files/index.js';
import { formatSize } from '../log.js';
import { forEachOf } from '../utils.js';
import { countUsers, fileIds } from './contents.js';
import { backupName, setOwner, type BackupContents, type BackupFile, type BackupFolder } from './folder.js';
import { withLock } from './lock.js';

/** How many files are uploaded, downloaded or deleted at a time. */
export const CONCURRENCY = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Where a backup keeps the database's copy while it's uploaded. */
const uploadDirectory = (directory: string) => {
  return path.join(directory, 'upload');
};

/**
 * Options of `backUp()`.
 *
 * @internal
 */
export type BackUpOptions = {
  /** The app's data: `<app>/.tiny`. */
  directory: string;
  /** Where it goes. */
  folder: BackupFolder;
  /** Days a backup is kept: older ones are deleted, once this one is made. Without it, none is. */
  keepDays?: number;
  /**
   * Copies the database to a file. By default over a connection of its own, at once: an app that has it open gives its
   * own way, which lets others in meanwhile.
   */
  copyDatabase?: (file: string) => Promise<void>;
  /** Stops it once it aborts: what's uploaded by then isn't uploaded again the next time. */
  signal?: AbortSignal;
  /** Called as it goes on, with what it's doing: `Uploading files: 3 of 12`. */
  onProgress?: (message: string) => void;
};

/** Copies the database in `directory` to `target`, over a connection of its own. */
const copyDatabaseIn = async (directory: string, target: string) => {
  const sqlite = new SQLite(databaseFile(directory), { fileMustExist: true });
  try {
    // All of it at once: it'd start over each time the app writes in between
    await sqlite.backup(target, { progress: () => Number.MAX_SAFE_INTEGER });
  } finally {
    sqlite.close();
  }
};

/** Makes the copy `file` one file, without a `-wal` beside it, and reads what it has. */
const readCopy = (file: string) => {
  const sqlite = new SQLite(file, { fileMustExist: true });
  try {
    sqlite.pragma('journal_mode = DELETE');
    return { users: countUsers(sqlite), ids: fileIds(sqlite) };
  } finally {
    sqlite.close();
  }
};

/**
 * Uploads the originals of `ids` that `folder`, which has `uploaded`, doesn't have. Resolves to all of them, with their
 * sizes, but those deleted since the database was copied, and to how many were uploaded.
 */
const uploadFiles = async (ids: string[], uploaded: Map<string, number>, options: BackUpOptions) => {
  const { directory, folder, signal, onProgress } = options;
  const files: BackupFile[] = [];
  const missing: string[] = [];
  for (const id of ids) {
    const size = uploaded.get(id);
    if (size === undefined) {
      missing.push(id);
    } else {
      files.push({ id, size });
    }
  }
  let done = 0;
  let count = 0;
  await forEachOf(missing, CONCURRENCY, async (id) => {
    try {
      const size = await folder.uploadFile(id, path.join(filesDirectory(directory), id, ORIGINAL), signal);
      files.push({ id, size });
      count++;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
    done++;
    onProgress?.(`Uploading files: ${done} of ${missing.length}`);
  });
  return { files, count };
};

/**
 * Deletes the backups in `folder` older than `keepDays`, but the one just made, `name`, and then the files among
 * `uploaded` that none of those left needs. If any of their lists can't be read, it rejects, with no file deleted.
 */
const prune = async (
  name: string,
  contents: BackupContents,
  uploaded: Map<string, number>,
  { folder, signal }: BackUpOptions,
  keepDays: number,
) => {
  const { backups, incomplete } = await folder.list(signal);
  const oldest = Date.now() - keepDays * DAY_MS;
  const old = backups.filter((backup) => backup.name !== name && backup.date.getTime() < oldest);
  // No other backup runs meanwhile, so those cut short stay so
  for (const each of [...old.map((backup) => backup.name), ...incomplete]) {
    await folder.remove(each, signal);
  }

  const unneeded = new Set(uploaded.keys());
  for (const { id } of contents.files) {
    unneeded.delete(id);
  }
  const kept = backups.filter((backup) => backup.name !== name && !old.includes(backup));
  if (unneeded.size > 0) {
    await forEachOf(kept, CONCURRENCY, async (backup) => {
      const { files } = await folder.readContents(backup.name, signal);
      for (const { id } of files) {
        unneeded.delete(id);
      }
    });
    await forEachOf(unneeded, CONCURRENCY, async (id) => {
      await folder.removeFile(id, signal);
    });
  }
  return { backups: old.length, files: unneeded.size };
};

/**
 * Backs the app's data up to its folder in a bucket, which it then belongs to (`belongsTo()`), and with `keepDays`,
 * deletes the backups there that are too old. The database is uploaded last, so one in the bucket has all its files
 * there. Rejects with a `LockedError` if another backup or a restore is running.
 *
 * @internal
 */
export const backUp = async (options: BackUpOptions) => {
  const { directory, folder, keepDays, signal, onProgress } = options;
  const { copyDatabase = (file) => copyDatabaseIn(directory, file) } = options;

  const upload = async (local: string) => {
    const copy = path.join(local, 'database.sqlite');
    const compressed = `${copy}.gz`;
    onProgress?.('Copying the database');
    const name = backupName(new Date());
    await copyDatabase(copy);
    const { users, ids } = readCopy(copy);
    await pipeline(fs.createReadStream(copy), createGzip(), fs.createWriteStream(compressed), { signal });
    const databaseSize = fs.statSync(copy).size;

    const uploaded = await folder.listFiles(signal);
    const { files, count } = await uploadFiles(ids, uploaded, options);
    const contents: BackupContents = { databaseSize, users, files };
    onProgress?.('Uploading the database');
    await folder.writeContents(name, contents, signal);
    // Before there's a backup in the folder that isn't this data's
    setOwner(directory, folder);
    const size = await folder.uploadDatabase(name, compressed, signal);
    return { name, size, contents, uploaded, count };
  };

  return await withLock(directory, async () => {
    const local = uploadDirectory(directory);
    // What a crash may have left
    fs.rmSync(local, { recursive: true, force: true });
    fs.mkdirSync(local);
    const { name, size, contents, uploaded, count } = await upload(local).finally(() => {
      fs.rmSync(local, { recursive: true, force: true });
    });

    const made = {
      /** The backup's name. */
      name,
      /** Its database's size, compressed, in bytes. */
      size,
      /** How many users it has. */
      users: contents.users,
      /** How many files it has. */
      files: contents.files.length,
      /** How many of those were uploaded: the rest were there already. */
      uploaded: count,
    };
    const none = { backups: 0, files: 0 };
    if (keepDays === undefined) {
      return { ...made, deleted: none, pruneError: undefined };
    }
    onProgress?.('Deleting old backups');
    try {
      return { ...made, deleted: await prune(name, contents, uploaded, options, keepDays), pruneError: undefined };
    } catch (error) {
      return { ...made, deleted: none, pruneError: error };
    }
  });
};

/**
 * What `backUp()` did. `pruneError` is why the old backups, or the files only they had, weren't deleted.
 *
 * @internal
 */
export type BackUpResult = Awaited<ReturnType<typeof backUp>>;

/**
 * What `backUp()` did, in a line.
 *
 * @internal
 */
export const describeBackup = ({ name, size, files, uploaded, deleted }: BackUpResult) => {
  const parts = [`${name}, the database ${formatSize(size)}`, `${files} file(s), ${uploaded} of them uploaded`];
  if (deleted.backups > 0 || deleted.files > 0) {
    parts.push(`deleted ${deleted.backups} old backup(s) and ${deleted.files} file(s) only they had`);
  }
  return parts.join('; ');
};

/** Deletes what a backup cut short by a crash left in `directory`: only to be called with it locked. */
export const removeUpload = (directory: string) => {
  fs.rmSync(uploadDirectory(directory), { recursive: true, force: true });
};
