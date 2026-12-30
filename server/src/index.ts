// Server-side core of tiny: database (Kysely), files, users, …
import { readFileSync } from 'node:fs';
import { createAuth, type AuthService } from './auth/index.js';
import { openDatabase, type DatabaseService, type DB, type Migration } from './database/index.js';
import { createReport, type CaughtError, type OnError } from './errors.js';
import { createEvents, type EventsMap, type EventsService } from './events/index.js';
import { createFiles, type FileThumbnails, type FilesService } from './files/index.js';
import { createJobs, type JobDefinitions, type JobsService, type StartJob } from './jobs/index.js';
import { createLog, resolveLogging, type Log, type LoggingOption } from './log.js';
import { createBackupFolder } from './s3/folder.js';
import { swapRestored, tidyRestores } from './s3/restore.js';
import { scheduleBackups } from './s3/schedule.js';
import type { Settings } from './settings.js';
import { stampLogs } from './timestamps.js';
import { repeat, run } from './utils.js';
import { createUsers, type UsersService } from './users/index.js';

export {
  createAuth,
  secretFile,
  TooManyAttemptsError,
  type AttemptOptions,
  type AuthOptions,
  type AuthService,
  type Session,
  type SignInOptions,
  type SignUpOptions,
  type VerifiedToken,
} from './auth/index.js';
export {
  addMigration,
  createDatabase,
  databaseFile,
  generateServerTypes,
  isUniqueViolation,
  openDatabase,
  rollbackDatabase,
  secret,
  serverTables,
  type DatabaseOptions,
  type DatabaseService,
  type DB,
  type GenerateTypesOptions,
  type MigrateOptions,
  type Migration,
  type RollbackOptions,
} from './database/index.js';
export {
  createEvents,
  type ConnectOptions,
  type EventsMap,
  type EventsOptions,
  type EventsService,
  type ServerEvents,
} from './events/index.js';
export {
  createFiles,
  filesDirectory,
  ORIGINAL,
  type FileThumbnail,
  type ThumbnailPlan,
  type FileKey,
  type FileThumbnails,
  type FileVariant,
  type FilesOptions,
  type FilesService,
  type OpenedVariant,
  type StoredFile,
  type StoredVariant,
  type ThumbnailsResult,
  type UpdateThumbnailsOptions,
  type WithFile,
} from './files/index.js';
export { createReport, type CaughtError, type OnError } from './errors.js';
export { createId } from './id.js';
export { defineJobs, job, type JobDefinition, type JobTools, type Json } from './jobs/define.js';
export type {
  InvalidJob,
  Job,
  JobDefinitions,
  JobKey,
  JobName,
  JobProps,
  JobRow,
  JobsService,
  JobStatus,
  StartedJob,
  StartJob,
  StartJobOptions,
} from './jobs/index.js';
export { backUp, type BackUpOptions, type BackUpResult } from './s3/backup.js';
export {
  belongsTo,
  createBackupFolder,
  type Backup,
  type BackupContents,
  type BackupFile,
  type BackupFolder,
} from './s3/folder.js';
export { createS3Client, type S3Client, type S3Options } from './s3/client.js';
export { LockedError } from './s3/lock.js';
export {
  isRestartRequested,
  onRestartRequest,
  prepareRestore,
  readCounts,
  readReplaced,
  requestRestart,
  requestUndo,
  type DataCounts,
  type PrepareRestoreOptions,
} from './s3/restore.js';
export { describeBackup } from './s3/schedule.js';
export {
  readEnvironment,
  readPrefix,
  readSettings,
  type Environment,
  type ReadEnvironmentOptions,
  type S3Settings,
  type Settings,
} from './settings.js';

/** This package's version, from its `package.json` (next to `dist`). */
export const version = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
).version;

export {
  createLog,
  formatDuration,
  logBackup,
  logLine,
  paint,
  resolveLogging,
  type Logging,
  type LoggingOption,
} from './log.js';
// Kysely's types for an app's queries, e.g. a `where` callback: `(eb: ExpressionBuilder<DB, 'table'>) => OperandExpression<SqlBool>`
export type { ExpressionBuilder, OperandExpression, SqlBool } from 'kysely';
export {
  createUsers,
  EmailTakenError,
  DEFAULT_ROLE,
  defaultRoles,
  hashPassword,
  maxEmailLength,
  passwordLength,
  validateEmail,
  validatePassword,
  verifyPassword,
  type AddUserOptions,
  type DefaultRole,
  type UsersOptions,
  type UpdateUserOptions,
  type UpdateUserSettings,
  type User,
  type UsersService,
} from './users/index.js';

/** What `createTinyServer()` takes. `J`: the app's jobs. */
export type TinyServerOptions<J extends JobDefinitions = JobDefinitions> = {
  /** Absolute path of the directory with the database and files (e.g. `<app>/.tiny`). */
  directory: string;
  /** The app's migrations, keyed by name. Run together with the server's own. */
  migrations: Record<string, Migration>;
  /** Thumbnails made of each image saved, keyed by variant name. @default {} */
  thumbnails?: FileThumbnails;
  /** The jobs `startJob()` runs in the background, by name: what `defineJobs()` gives. @default {} */
  jobs?: J;
  /** Backs the app up to S3 on a schedule, if `s3` is set: what `readSettings()` gives. Not at all without it. */
  backups?: Pick<Settings, 's3' | 'everyHours' | 'keepDays'>;
  /** Reports each migration run. @default `console.log`, after the time */
  log?: (message: string) => void;
  /** All roles a user can have: `defaultRoles` and the app's own. @default defaultRoles */
  roles?: readonly string[];
  /**
   * Puts what `tiny restore` has ready in place before the database is opened, and deletes what backups and restores
   * leave behind. @default false
   */
  restores?: boolean;
  /** Whether it's development, where a job that's cut short isn't taken for a crash of the app. @default false */
  isDev?: boolean;
  /**
   * Whether it's opened to build the app, which can be beside one that runs, with the same `directory`: the jobs are
   * left alone then, and none can be started. @default false
   */
  isBuilding?: boolean;
  /**
   * Logs the database's queries, the files' operations and the events sent as they happen: `true` for all, or
   * `{ database: false }` for all but some. @default false
   */
  logging?: LoggingOption;
  /**
   * The app's time zone, such as `Europe/Riga`: that of the time each message logged starts with, by the whole process.
   * @default the local one, with its offset in the log
   */
  timezone?: string;
  /**
   * Called with each error the server catches and carries on from, once it's logged, such as a background job's: to
   * report it, such as to Sentry.
   */
  onError?: OnError;
};

/** How often files nothing has, folders with no file, and old jobs are deleted. */
const TIDY_EVERY_MINUTES = 60;

/** Logs an error the server caught, then gives it to the app's `onError`. */
type Report = ReturnType<typeof createReport>;

/**
 * The services of `createTinyServer()`. `T`: the database's tables' types, the server's (`DB`) or an app's that extend
 * them. `R`: the app's roles. `E`: the app's events, by type.
 */
export type TinyServices<T extends DB = DB, R extends string = string, E extends object = EventsMap> = {
  /** The database (`database.db` is Kysely), migrated. */
  database: DatabaseService<T>;
  /** Files. */
  files: FilesService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService<R>;
  /** Signs users up, in and out, as JWTs. */
  auth: AuthService<R>;
  /** Pushes events to the browsers connected to this process, as Server-Sent Events. */
  events: EventsService<E, R>;
};

/** What `startJobFunction()` takes: the job, given `S`, the services and a signal, and how its failure is reported. */
export type JobOptions<S> = {
  /** The work to run in the background. */
  job: (services: S) => Promise<void>;
  /** What it's reported with if it throws: `{ message: "Couldn't send a post", context: { postId } }`. */
  error: Pick<CaughtError, 'message' | 'context'>;
};

/**
 * What `createTinyServer()` resolves to: the services, and what runs and stops them. `T`: the database's tables' types,
 * the server's (`DB`) or an app's that extend them. `R`: the app's roles, `options.roles`. `E`: the app's events, by
 * type. `J`: the app's jobs, `options.jobs`.
 */
export type TinyServer<
  T extends DB = DB,
  R extends string = string,
  E extends object = EventsMap,
  J extends JobDefinitions = JobDefinitions,
> = TinyServices<T, R, E> & {
  /** Lists the jobs that were started, starts them again, and cancels and deletes them. */
  jobs: JobsService<J>;
  /**
   * Runs one of `options.jobs` in the background, by its name and props, such as sending an email to each subscriber
   * after the command that starts it has responded. A job runs once at a time: starting one that's running does nothing.
   */
  startJob: StartJob<J>;
  /**
   * Runs `job`, one without a name, in the background, until the backend starts its jobs by name too. It's given the
   * services, and a `signal` that aborts once the app is asked to shut down: the job ends at the next step, and `close()`
   * waits for it before closing the database. Once that's asked, a job isn't started. What it throws is reported with
   * `error`'s `message` and `context`, unless the signal has aborted by then: a job stopped part way isn't a failure.
   */
  startJobFunction: (options: JobOptions<TinyServices<T, R, E> & { signal: AbortSignal }>) => void;
  /**
   * Ends the event streams and the background jobs, such as making missing thumbnails: for when the app is asked to
   * shut down. Requests still being handled can go on using the rest.
   */
  stop: () => void;
  /** Stops, waits for the background jobs to end, and closes the database: once no request needs it any more. */
  close: () => Promise<void>;
};

/** Deletes the files nothing has, then the folders with no file; logs what it deleted, or reports that it failed. */
const tidyFiles = async (files: FilesService, log: Log, report: Report) => {
  try {
    const collected = await files.collect();
    const swept = await files.sweep();
    if (collected.length > 0) {
      log(`deleted ${collected.length} unused file(s)`);
    }
    if (swept.length > 0) {
      log(`deleted ${swept.length} leftover folder(s)`);
    }
  } catch (error) {
    report({ message: 'Deleting unused files failed', error });
  }
};

/**
 * Makes (or plans) the images' missing thumbnails and deletes the ones no longer defined; logs what it did, or reports
 * that it failed. Stops after the image it's at once `signal` aborts.
 */
const updateThumbnails = async (files: FilesService, log: Log, report: Report, signal: AbortSignal) => {
  try {
    const { made, planned, deleted } = await files.thumbnails({ signal });
    if (made.length > 0) {
      log(`made ${made.length} missing thumbnail(s)`);
    }
    if (planned.length > 0) {
      log(`planned ${planned.length} missing lazy thumbnail(s), made when first read`);
    }
    if (deleted.length > 0) {
      log(`deleted ${deleted.length} thumbnail(s) no longer defined`);
    }
  } catch (error) {
    report({ message: 'Updating thumbnails failed', error });
  }
};

/**
 * The servers this process has open, each by the directory of its database. One for each, not one for each directory: in
 * dev, the one a reload replaces is closed after the next has opened. Not in this module's own state, which a reload may
 * make another of.
 */
const opened = ((globalThis as Record<symbol, unknown>)[Symbol.for('@ampatspell/tiny-server/opened')] ??=
  new Set()) as Set<{ directory: string }>;

/**
 * Opens the database in `directory` (creating it if needed) and runs all pending migrations.
 * Rejects if a migration fails.
 */
export const createTinyServer = async <
  T extends DB = DB,
  R extends string = string,
  E extends object = EventsMap,
  J extends JobDefinitions = JobDefinitions,
>(
  options: TinyServerOptions<J>,
): Promise<TinyServer<T, R, E, J>> => {
  const { directory, migrations } = options;
  const logging = resolveLogging(options.logging);
  stampLogs(options.timezone);
  const report = createReport(options.onError);
  if (options.restores) {
    const isOpen = [...opened].some((server) => server.directory === directory);
    await swapRestored({ directory, migrations, isOpen, report });
  }
  const database = await openDatabase<T>({ ...options, logging: logging.database });
  const entry = { directory };
  opened.add(entry);

  const createServices = () => {
    const files = createFiles(database, { ...options, logging: logging.files });
    // `R` names `options.roles`
    const users = createUsers<T, R>(database, {
      roles: options.roles as readonly R[] | undefined,
      onError: options.onError,
    });
    const events = createEvents<E, R>(users, { logging: logging.events });
    const auth = createAuth(database, users, { directory, onDidSignOut: events.disconnectSession });
    const services = { database, files, users, auth, events };
    const appJobs = createJobs<T, J>(database, {
      // Without any, `J` is its default: any names
      jobs: options.jobs ?? ({} as J),
      services,
      isDev: options.isDev ?? false,
      isBuilding: options.isBuilding ?? false,
      onError: options.onError,
    });
    return { services, appJobs };
  };

  const closeDatabase = async () => {
    await database.close();
    opened.delete(entry);
  };

  const { services, appJobs } = await run(async () => {
    try {
      const created = createServices();
      await created.appJobs.recover();
      return created;
    } catch (error) {
      // So that it can be opened again, such as once a backup is restored
      await closeDatabase();
      throw error;
    }
  });
  const { files, users, events, auth } = services;

  const stopping = new AbortController();
  /** The background jobs running now, but for `appJobs`': the database is closed once they're done. */
  const running = new Set<Promise<void>>();
  const runJob = async (job: () => Promise<void>) => {
    if (stopping.signal.aborted) {
      return;
    }
    const ended = job();
    running.add(ended);
    try {
      await ended;
    } finally {
      running.delete(ended);
    }
  };
  // What the background jobs did to the files is logged without `logging` too: with it, the files service says it all
  const logFiles = createLog('files', 'magenta', !logging.files);
  const tidy = async () => {
    await tidyFiles(files, logFiles, report);
    await appJobs.tidy();
    if (options.restores) {
      await tidyRestores(directory, report);
    }
  };
  // Now and an hour after each run ends: starting up doesn't wait for it, and a failure is only reported
  repeat(() => runJob(tidy), TIDY_EVERY_MINUTES, stopping.signal);
  // Once, as the thumbnails only change with the app: starting up doesn't wait for it either
  void runJob(() => updateThumbnails(files, logFiles, report, stopping.signal));
  if (options.backups?.s3) {
    const { s3, everyHours, keepDays } = options.backups;
    scheduleBackups({
      directory,
      folder: createBackupFolder(s3),
      keepDays,
      everyHours,
      copyDatabase: database.copy,
      report,
      runJob,
      signal: stopping.signal,
    });
  }

  const startJobFunction: TinyServer<T, R, E>['startJobFunction'] = ({ job, error: { message, context } }) => {
    const { signal } = stopping;
    void runJob(async () => {
      try {
        await job({ ...services, signal });
      } catch (error) {
        if (!signal.aborted) {
          report({ message, error, context });
        }
      }
    });
  };

  const stop = () => {
    stopping.abort();
    appJobs.stop();
    events.stop();
  };

  const close = async () => {
    stop();
    await Promise.all([...running, appJobs.close()]);
    await closeDatabase();
  };

  return {
    database,
    files,
    users,
    auth,
    events,
    jobs: appJobs.jobs,
    startJob: appJobs.startJob,
    startJobFunction,
    stop,
    close,
  };
};
