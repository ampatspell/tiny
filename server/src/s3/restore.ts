// Restoring a backup. The running app has the database open, so it's done in two parts: `prepareRestore()`, which
// `tiny restore` runs, downloads the backup beside the app's data and checks it, and `swapRestored()` puts it in place as
// the app next starts, before it opens the database. In the app's data:
//
//   restore/        the download: `database.sqlite`, `files`, and the folder it then belongs to
//   restore.json    the request to swap it in: a download without one isn't whole
//   replacing/      what's being replaced, while it's swapped
//   replaced/       what the last restore replaced, for `requestUndo()`
//   restart         asks the running app to restart
import SQLite from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { databaseFile, serverMigrations, type Migration } from '../database/index.js';
import type { createReport } from '../errors.js';
import { filesDirectory, ORIGINAL } from '../files/index.js';
import type { JobDefinitions } from '../jobs/index.js';
import { stopRestoredJobs } from '../jobs/restored.js';
import { formatSize, logBackup, logJobs } from '../log.js';
import { forEachOf, run } from '../utils.js';
import { CONCURRENCY, removeUpload } from './backup.js';
import { countUsers, fileIds, hasTable } from './contents.js';
import { OWNER_FILE, setOwner, type BackupFile, type BackupFolder } from './folder.js';
import { LockedError, withLock } from './lock.js';

const HOUR_MS = 60 * 60 * 1000;
/** How long a download waits for the app to start: a deploy weeks later would put old data back. */
const REQUEST_EXPIRES_MS = 24 * HOUR_MS;
/** How long what a restore replaced is kept: it may take as much disk as the data itself. */
const KEEP_REPLACED_MS = 7 * 24 * HOUR_MS;

const DOWNLOAD = 'restore';
const REPLACING = 'replacing';
const REPLACED = 'replaced';
const REQUEST_FILE = 'restore.json';
const RESTART_FILE = 'restart';
/** In `replacing` and `replaced`: what was replaced. */
const INFO_FILE = 'info.json';

/** The data that's swapped. `secret` stays, and so do the copies made before migrations. */
const DATA = ['database.sqlite', 'database.sqlite-wal', 'database.sqlite-shm', 'files'];

/** Data to swap in as the app starts. */
type RestoreRequest = {
  /** The folder it's in: a download, or what the last restore replaced. */
  source: typeof DOWNLOAD | typeof REPLACED;
  /** The files and folders that are swapped, if they're there. */
  items: string[];
  /** When it was asked for. */
  requestedAt: string;
  /**
   * Set once it has begun: the current data is being moved out, then the new moved in, and then all that's left is
   * tidying. Each can be done again from its start, so one cut short is finished at the next.
   */
  phase?: 'out' | 'in' | 'done';
};

/** What a restore replaced, as `replaced` has it. */
type ReplacedInfo = {
  items: string[];
  replacedAt: string;
};

/** Reads `file`, JSON; `undefined` if it isn't there. */
const readJson = <T>(file: string) => {
  if (!fs.existsSync(file)) {
    return;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new Error(`[tiny] ${file} can't be read`, { cause: error });
  }
};

/** Writes `value` to `file` as JSON: all of it, or, if it's cut short, none. */
const writeJson = (file: string, value: unknown) => {
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value), { flush: true });
  fs.renameSync(temporary, file);
};

const readRequest = (directory: string) => {
  return readJson<RestoreRequest>(path.join(directory, REQUEST_FILE));
};

const writeRequest = (directory: string, request: RestoreRequest) => {
  writeJson(path.join(directory, REQUEST_FILE), request);
};

const remove = (target: string) => {
  fs.rmSync(target, { recursive: true, force: true });
};

/** Drops `request`, and its download. What a restore replaced stays, to be asked for again. */
const discard = (directory: string, request: RestoreRequest) => {
  // First: without it, what's left is a download that isn't whole
  remove(path.join(directory, REQUEST_FILE));
  if (request.source === DOWNLOAD) {
    remove(path.join(directory, DOWNLOAD));
  }
};

/** Drops what an earlier restore asked for, as another is. Throws if that one has begun. */
const discardPending = (directory: string) => {
  const request = readRequest(directory);
  if (request?.phase !== undefined) {
    throw new Error('[tiny] A restore was cut short as the app started: start the app, which finishes it');
  }
  if (request) {
    discard(directory, request);
  }
};

/**
 * How many users and files a database has.
 *
 * @internal
 */
export type DataCounts = {
  users: number;
  files: number;
};

const countData = (file: string): DataCounts | undefined => {
  if (!fs.existsSync(file)) {
    return;
  }
  const sqlite = new SQLite(file, { readonly: true });
  try {
    return { users: countUsers(sqlite), files: fileIds(sqlite).length };
  } finally {
    sqlite.close();
  }
};

/**
 * How many users and files the app's data in `directory` has; `undefined` without any. Throws if it's damaged.
 *
 * @internal
 */
export const readCounts = (directory: string) => {
  return countData(databaseFile(directory));
};

/**
 * What the last restore in `directory` replaced, if it's still kept: when, and until when.
 *
 * @internal
 */
export const readReplaced = (directory: string) => {
  const info = readJson<ReplacedInfo>(path.join(directory, REPLACED, INFO_FILE));
  if (!info) {
    return;
  }
  const replacedAt = new Date(info.replacedAt);
  return { items: info.items, replacedAt, expiresAt: new Date(replacedAt.getTime() + KEEP_REPLACED_MS) };
};

/**
 * Checks the downloaded database `file`, of `size` bytes, and has its thumbnails made again: their contents aren't in
 * the backup. Throws if it's damaged.
 */
const prepareDatabase = (file: string, size: number) => {
  const actual = fs.statSync(file).size;
  if (actual !== size) {
    throw new Error(`[tiny] The backup's database is ${actual} bytes, not ${size}`);
  }
  const sqlite = new SQLite(file, { fileMustExist: true });
  try {
    const result = sqlite.pragma('integrity_check', { simple: true });
    if (result !== 'ok') {
      throw new Error(`[tiny] The backup's database is damaged: ${String(result)}`);
    }
    if (hasTable(sqlite, 'file_variants')) {
      // As those not made yet: lazy ones are made when first read, the others as the app starts
      sqlite.prepare('update file_variants set size = null where variant <> ?').run(ORIGINAL);
    }
  } finally {
    sqlite.close();
  }
};

/** Whether `file` is there, with `size` bytes. */
const isWhole = (file: string, size: number) => {
  return fs.statSync(file, { throwIfNoEntry: false })?.size === size;
};

/** Makes `target` the file `source`, without copying it where the disk can link it. Returns whether it could. */
const linkFile = (source: string, target: string) => {
  try {
    fs.linkSync(source, target);
    return true;
  } catch {
    // Deleted by the app meanwhile, or the disk can't link: downloaded instead
    return false;
  }
};

/**
 * Options of `prepareRestore()`.
 *
 * @internal
 */
export type PrepareRestoreOptions = {
  /** The app's data: `<app>/.tiny`. Made if it isn't there. */
  directory: string;
  /** Where the backup is. */
  folder: BackupFolder;
  /** The backup's name. */
  name: string;
  /**
   * Whether the data then belongs to `folder` (`belongsTo()`), to be backed up there: not if it's another instance's.
   */
  isOwner: boolean;
  /** Stops it once it aborts. */
  signal?: AbortSignal;
  /** Called as it goes on, with what it's doing: `Downloading files: 3 of 12`. */
  onProgress?: (message: string) => void;
};

/** Throws unless the disk `directory` is on has room for `size` more bytes. */
const assertRoom = (directory: string, size: number) => {
  const { bavail, bsize } = fs.statfsSync(directory);
  const room = bavail * bsize;
  if (room < size) {
    const needed = `it takes ${formatSize(size)} beside the current data, and ${formatSize(room)} is free`;
    throw new Error(`[tiny] The disk has no room for the backup: ${needed}`);
  }
};

/**
 * Downloads a backup beside the app's data in `directory` and checks it, for the app to swap in when it next starts,
 * within a day. Files the app has already are linked, not downloaded. If it rejects, nothing is swapped in. Rejects with
 * a `LockedError` if a backup or another restore is running.
 *
 * @internal
 */
export const prepareRestore = async (options: PrepareRestoreOptions) => {
  const { directory, folder, name, isOwner, signal, onProgress } = options;

  const download = async (target: string) => {
    onProgress?.('Reading what the backup has');
    const contents = await folder.readContents(name, signal);
    const current = filesDirectory(directory);
    const originalIn = (files: string, { id }: BackupFile) => path.join(files, id, ORIGINAL);
    const missing = contents.files.filter((file) => !isWhole(originalIn(current, file), file.size));
    assertRoom(
      directory,
      missing.reduce((sum, file) => sum + file.size, contents.databaseSize),
    );

    onProgress?.('Downloading the database');
    const database = databaseFile(target);
    await folder.downloadDatabase(name, database, signal);
    prepareDatabase(database, contents.databaseSize);

    const files = filesDirectory(target);
    fs.mkdirSync(files);
    let done = 0;
    let downloaded = 0;
    await forEachOf(contents.files, CONCURRENCY, async (file) => {
      const original = originalIn(files, file);
      fs.mkdirSync(path.dirname(original));
      const source = originalIn(current, file);
      const isLinked = isWhole(source, file.size) && linkFile(source, original);
      if (!isLinked) {
        await folder.downloadFile(file.id, original, signal);
        downloaded++;
      }
      if (!isWhole(original, file.size)) {
        throw new Error(`[tiny] The backup's file ${file.id} isn't ${file.size} bytes, as it should be`);
      }
      done++;
      onProgress?.(`Downloading files: ${done} of ${contents.files.length}`);
    });
    return { files: contents.files.length, downloaded };
  };

  fs.mkdirSync(directory, { recursive: true });
  return await withLock(directory, async () => {
    discardPending(directory);
    const target = path.join(directory, DOWNLOAD);
    remove(target);
    fs.mkdirSync(target);
    try {
      const result = await download(target);
      if (isOwner) {
        setOwner(target, folder);
      }
      const items = isOwner ? [...DATA, OWNER_FILE] : DATA;
      // Last: what's there is whole
      writeRequest(directory, { source: DOWNLOAD, items, requestedAt: new Date().toISOString() });
      return result;
    } catch (error) {
      remove(target);
      throw error;
    }
  });
};

/**
 * Has the app swap what the last restore in `directory` replaced back in, when it next starts, within a day. Rejects if
 * there's none, or with a `LockedError` if a backup or a restore is running.
 *
 * @internal
 */
export const requestUndo = async (directory: string) => {
  await withLock(directory, async () => {
    discardPending(directory);
    const replaced = readReplaced(directory);
    if (!replaced) {
      throw new Error('[tiny] No restore to undo: what one replaced is kept for a week');
    }
    writeRequest(directory, { source: REPLACED, items: replaced.items, requestedAt: new Date().toISOString() });
  });
};

/** Swaps in what `request` names: renames within `directory`, so it's quick. */
const swap = (directory: string, request: RestoreRequest) => {
  const { source, items } = request;
  const incoming = path.join(directory, source);
  const outgoing = path.join(directory, REPLACING);
  const replaced = path.join(directory, REPLACED);

  let { phase } = request;
  const enter = (next: NonNullable<RestoreRequest['phase']>) => {
    phase = next;
    writeRequest(directory, { ...request, phase });
  };

  if (phase === undefined) {
    remove(outgoing);
    fs.mkdirSync(outgoing);
    const info: ReplacedInfo = { items, replacedAt: new Date().toISOString() };
    writeJson(path.join(outgoing, INFO_FILE), info);
    enter('out');
  }
  if (phase === 'out') {
    for (const item of items) {
      const current = path.join(directory, item);
      if (fs.existsSync(current)) {
        fs.renameSync(current, path.join(outgoing, item));
      }
    }
    enter('in');
  }
  if (phase === 'in') {
    for (const item of items) {
      const next = path.join(incoming, item);
      if (fs.existsSync(next)) {
        fs.renameSync(next, path.join(directory, item));
      }
    }
    enter('done');
  }
  // Already renamed, if it was cut short right after
  if (fs.existsSync(outgoing)) {
    remove(replaced);
    fs.renameSync(outgoing, replaced);
  }
  remove(path.join(directory, DOWNLOAD));
  remove(path.join(directory, REQUEST_FILE));
};

/** Names of the migrations that have run in the database `file`, and aren't in `migrations` or the server's. */
const unknownMigrations = (file: string, migrations: Record<string, Migration>) => {
  const sqlite = new SQLite(file, { fileMustExist: true });
  try {
    if (!hasTable(sqlite, 'kysely_migration')) {
      return [];
    }
    const names = sqlite.prepare('select name from kysely_migration order by name').pluck().all() as string[];
    return names.filter((name) => !Object.hasOwn(migrations, name) && !Object.hasOwn(serverMigrations, name));
  } finally {
    sqlite.close();
  }
};

/** Logs an error and gives it to the app's `onError`. */
type Report = ReturnType<typeof createReport>;

export type SwapRestoredOptions = {
  /** The app's data: `<app>/.tiny`. */
  directory: string;
  /** The app's migrations, keyed by name: a backup with others isn't swapped in. */
  migrations: Record<string, Migration>;
  /** The app's jobs and tiny's own, by name: what of those in the backup still runs by itself. */
  jobs: JobDefinitions;
  /** Whether this process has opened the database there already: then nothing is swapped. */
  isOpen: boolean;
  report: Report;
};

/** Whether `request` has waited for too long. */
const isExpired = (request: RestoreRequest) => {
  return Date.now() - new Date(request.requestedAt).getTime() > REQUEST_EXPIRES_MS;
};

/** Drops `request`, which has waited for too long, and logs it. */
const expire = (directory: string, request: RestoreRequest) => {
  discard(directory, request);
  logBackup("dropped what `tiny restore` had ready: the app didn't start within a day of it");
};

/**
 * Swaps in what `prepareRestore()` or `requestUndo()` has ready in `directory`, if anything: to be called as the app
 * starts, before it opens the database. Finishes a swap that was cut short. A backup with migrations the app doesn't
 * have is dropped, and reported: the app then starts with the data it has.
 */
export const swapRestored = async ({ directory, migrations, jobs, isOpen, report }: SwapRestoredOptions) => {
  // It has just started
  remove(path.join(directory, RESTART_FILE));
  const request = readRequest(directory);
  if (!request) {
    return;
  }
  // Not locked: nothing else begins while this one is there
  if (request.phase !== undefined) {
    swap(directory, request);
    logBackup('finished a restore that was cut short');
    return;
  }
  if (isOpen) {
    logBackup('`tiny restore` has data ready: stop the dev server and start it again to swap it in');
    return;
  }

  const stopJobs = (file: string) => {
    if (!fs.existsSync(file)) {
      // The app had no data yet, which a restore replaced
      return 0;
    }
    return stopRestoredJobs(file, jobs);
  };

  const swapNow = async () => {
    if (isExpired(request)) {
      expire(directory, request);
      return;
    }
    // Not what was replaced: this app has run with that
    const unknown = run(() => {
      if (request.source === REPLACED) {
        return [];
      }
      return unknownMigrations(databaseFile(path.join(directory, DOWNLOAD)), migrations);
    });
    if (unknown.length > 0) {
      discard(directory, request);
      const message = 'Not restored: the backup is from a newer build';
      report({ message, error: new Error(`This one doesn't have its migrations: ${unknown.join(', ')}`) });
      return;
    }
    // Before it's in place: a crash in between would start them. Not as it's downloaded, up to a day before, as the app
    // runs on until now
    const stopped = stopJobs(databaseFile(path.join(directory, request.source)));
    swap(directory, request);
    if (request.source === DOWNLOAD) {
      logBackup('restored the backup; what it replaced is kept for a week: `tiny restore --undo`');
    } else {
      logBackup('undid the restore; what it had is kept for a week: `tiny restore --undo`');
    }
    if (stopped > 0) {
      logJobs(`${stopped} job(s) hadn't ended in what's restored: they only run again if they're started by hand`);
    }
  };
  try {
    await withLock(directory, swapNow);
  } catch (error) {
    if (error instanceof LockedError) {
      report({ message: 'Not restored: a backup is running, so it waits for the next start', error });
      return;
    }
    if (readRequest(directory)?.phase !== undefined) {
      // Some of the data is moved already: the next start goes on from there
      throw error;
    }
    discard(directory, request);
    report({ message: 'Not restored', error });
  }
};

/**
 * Deletes what backups and restores leave in `directory`: what a crash cut short, a download the app didn't start with
 * within a day, and what a restore replaced a week ago. Not while one is running.
 */
export const tidyRestores = async (directory: string) => {
  const tidy = async () => {
    removeUpload(directory);
    const request = readRequest(directory);
    if (!request) {
      remove(path.join(directory, DOWNLOAD));
    } else if (isExpired(request)) {
      expire(directory, request);
    } else if (request.source === REPLACED) {
      return;
    }
    const replaced = readReplaced(directory);
    if (replaced && replaced.expiresAt.getTime() < Date.now()) {
      remove(path.join(directory, REPLACED));
      logBackup('deleted what the last restore replaced, a week ago');
    }
  };
  try {
    await withLock(directory, tidy);
  } catch (error) {
    if (!(error instanceof LockedError)) {
      throw error;
    }
  }
};

/**
 * Asks the app that runs on `directory` to restart, if one does: see `onRestartRequest()`.
 *
 * @internal
 */
export const requestRestart = (directory: string) => {
  fs.writeFileSync(path.join(directory, RESTART_FILE), '');
};

/**
 * Whether `requestRestart()` was called and no app has seen it yet.
 *
 * @internal
 */
export const isRestartRequested = (directory: string) => {
  return fs.existsSync(path.join(directory, RESTART_FILE));
};

/** How often the app looks for a request to restart: a volume may not tell of changes made in it. */
const LOOK_EVERY_MS = 1000;

/**
 * Calls `fn` once the app is asked to restart (`requestRestart()`). The process is kept alive meanwhile only with
 * `isAlive`. Returns what stops looking.
 *
 * @internal
 */
export const onRestartRequest = (directory: string, fn: () => void, { isAlive = false } = {}) => {
  const timer = setInterval(() => {
    if (isRestartRequested(directory)) {
      clearInterval(timer);
      remove(path.join(directory, RESTART_FILE));
      fn();
    }
  }, LOOK_EVERY_MS);
  if (!isAlive) {
    timer.unref();
  }
  return () => {
    clearInterval(timer);
  };
};
