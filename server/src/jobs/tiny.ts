// tiny's own background jobs, which an app adds to its own: backing it up, deleting what nothing uses, and keeping
// thumbnails up to date.
import { messageOf, type createReport } from '../errors.js';
import type { FilesService } from '../files/index.js';
import type { TinyServices } from '../index.js';
import { logBackup, type Log } from '../log.js';
import { backUp, describeBackup } from '../s3/backup.js';
import { belongsTo, createBackupFolder } from '../s3/folder.js';
import { LockedError } from '../s3/lock.js';
import { tidyRestores } from '../s3/restore.js';
import type { S3Settings } from '../settings.js';
import { run, type Any } from '../utils.js';
import { job, type JobDefinition, type JobEvery, type JobInterval, type JobTime } from './define.js';

/** When tiny's own jobs run, by their name: `false` leaves one out. */
export type TinyJobsOptions = {
  /**
   * Backs the app up to S3, if a bucket is set. It's tried again an hour after it failed, and as the app starts if it
   * was cut short. `every`: when it does. @default { hours: 24 }. `keepDays`: how many days a backup is kept, before
   * the job deletes it. @default 30
   */
  backup?: { every?: JobInterval | JobTime; keepDays?: number } | false;
  /**
   * Deletes the files that nothing has, folders with no file, jobs that were done a week ago, and what backups and
   * restores leave behind. `every`: when it runs. @default { hours: 1 }, 'start' in development
   */
  tidy?: { every?: JobEvery } | false;
  /**
   * Makes the images' missing thumbnails, and deletes those that are no longer defined. `every`: when it runs.
   * @default 'start', as they only change with the app
   */
  thumbnails?: { every?: JobEvery } | false;
};

/** tiny's own jobs, by their name, as `O`, its options, has them: `false` for one that's left out. */
export type TinyJobs<O extends TinyJobsOptions = TinyJobsOptions> = {
  [K in keyof TinyJobsOptions]-?: O[K] extends false ? false : JobDefinition<undefined>;
};

/** What tiny's own jobs need that an app's aren't given. */
export type TinyTools = {
  /** The directory of the database and files. */
  directory: string;
  /** The bucket it's backed up to, if any. */
  s3: S3Settings | undefined;
  /** Whether what backups and restores leave behind is deleted. */
  hasRestores: boolean;
  /** Logs what they did to the files. */
  logFiles: Log;
  /** Reports what failed, but isn't a failure of the job. */
  report: ReturnType<typeof createReport>;
  /** Deletes the jobs that were done a week ago, and resolves to how many. */
  tidyJobs: () => Promise<number>;
};

/**
 * What a job's services have `TinyTools` by, for tiny's own. By `Symbol.for()`, as a reload in dev can make another of
 * this module.
 */
const TOOLS = Symbol.for('@ampatspell/tiny-server/jobs/tools');

/** `services` with `tools`, which only tiny's own jobs know of. */
export const withTools = <S extends object>(services: S, tools: TinyTools): S => {
  return { ...services, [TOOLS]: tools };
};

/** What the `backup` job is marked with. */
const NEEDS_BUCKET = Symbol.for('@ampatspell/tiny-server/jobs/needs-bucket');

/**
 * `definition` as the app has it: without a bucket, `backup` doesn't run by itself. Started by hand, it says what's
 * missing.
 */
export const withBucket = (definition: JobDefinition<Any, Any>, { s3 }: Pick<TinyTools, 's3'>) => {
  if (s3 || !(NEEDS_BUCKET in definition)) {
    return definition;
  }
  return { ...definition, every: undefined, retry: undefined, isResumed: undefined };
};

const toolsOf = (services: TinyServices) => {
  return (services as unknown as Record<typeof TOOLS, TinyTools>)[TOOLS];
};

/** What it did, for the job's report: `Deleted 4 unused file(s), 2 leftover folder(s)`. */
const describe = (did: string, counts: { count: number; what: string }[]) => {
  const parts = counts.filter(({ count }) => count > 0).map(({ count, what }) => `${count} ${what}`);
  if (parts.length === 0) {
    return;
  }
  return `${did} ${parts.join(', ')}`;
};

const createBackup = (every: JobInterval | JobTime, keepDays: number) => {
  if (!Number.isSafeInteger(keepDays) || keepDays < 1) {
    throw new Error(`[tiny] The keepDays of tiny's backup job has to be a whole number, 1 or more, not ${keepDays}`);
  }
  const definition = job({
    every,
    retry: { hours: 1 },
    // What it has uploaded isn't uploaded again
    isResumed: true,
    run: async ({ signal, report, ...services }) => {
      const tools = toolsOf(services);
      const { directory, s3 } = tools;
      if (!s3) {
        throw new Error("There's no bucket to back up to: S3_ENDPOINT and the bucket's other variables aren't set");
      }
      const folder = createBackupFolder(s3);
      const { backups } = await folder.list(signal);
      if (backups.length > 0 && !belongsTo(directory, folder)) {
        // This one would become the latest, and push the others out
        throw new Error(
          `${folder.location} has backups of other data than this app's: run \`tiny restore\` to continue from its ` +
            'latest, or `tiny backup` to add to them',
        );
      }
      const copyDatabase = services.database.copy;
      try {
        const result = await backUp({ directory, folder, keepDays, copyDatabase, signal, onProgress: report });
        const description = describeBackup(result);
        logBackup(`backed up to S3: ${description}`);
        report(description);
        // Not a failure: it'd be tried again, which would make another backup
        if (result.pruneError !== undefined && !signal.aborted) {
          tools.report({ message: 'Deleting old backups from S3 failed', error: result.pruneError });
        }
      } catch (error) {
        if (!(error instanceof LockedError)) {
          throw error;
        }
        // Such as by `tiny backup`
        report('Not backed up: a backup or a restore was running already');
      }
    },
  });
  return { ...definition, [NEEDS_BUCKET]: true };
};

const tidyFiles = async (files: FilesService, log: Log) => {
  const collected = await files.collect();
  if (collected.length > 0) {
    log(`deleted ${collected.length} unused file(s)`);
  }
  const swept = await files.sweep();
  if (swept.length > 0) {
    log(`deleted ${swept.length} leftover folder(s)`);
  }
  return { collected: collected.length, swept: swept.length };
};

/** Calls each of `parts`, even if one before it fails: throws what they threw once all are done. */
const runEach = async (parts: (() => Promise<void>)[], signal: AbortSignal) => {
  const errors: unknown[] = [];
  for (const part of parts) {
    if (signal.aborted) {
      break;
    }
    try {
      await part();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 1) {
    throw new AggregateError(errors, errors.map(messageOf).join('; '));
  }
  if (errors.length === 1) {
    throw errors[0];
  }
};

const createTidy = (every: JobEvery) => {
  return job({
    every,
    run: async ({ signal, report, ...services }) => {
      const { directory, hasRestores, logFiles, tidyJobs } = toolsOf(services);
      let collected = 0;
      let swept = 0;
      let jobs = 0;
      const parts = [
        async () => {
          ({ collected, swept } = await tidyFiles(services.files, logFiles));
        },
        async () => {
          jobs = await tidyJobs();
        },
        async () => {
          if (hasRestores) {
            await tidyRestores(directory);
          }
        },
      ];
      try {
        await runEach(parts, signal);
      } finally {
        const done = describe('Deleted', [
          { count: collected, what: 'unused file(s)' },
          { count: swept, what: 'leftover folder(s)' },
          { count: jobs, what: 'old job(s)' },
        ]);
        report(done ?? 'Nothing to delete');
      }
    },
  });
};

const createThumbnails = (every: JobEvery) => {
  return job({
    every,
    run: async ({ signal, report, ...services }) => {
      const { logFiles } = toolsOf(services);
      // Stops after the image it's at once `signal` aborts
      const { made, planned, deleted } = await services.files.thumbnails({ signal });
      if (made.length > 0) {
        logFiles(`made ${made.length} missing thumbnail(s)`);
      }
      if (planned.length > 0) {
        logFiles(`planned ${planned.length} missing lazy thumbnail(s), made when first read`);
      }
      if (deleted.length > 0) {
        logFiles(`deleted ${deleted.length} thumbnail(s) no longer defined`);
      }
      const done = [
        describe('Made', [{ count: made.length, what: 'missing thumbnail(s)' }]),
        describe('Planned', [{ count: planned.length, what: 'lazy one(s), made when first read' }]),
        describe('Deleted', [{ count: deleted.length, what: 'no longer defined' }]),
      ].filter((line) => line !== undefined);
      if (done.length === 0) {
        report('Nothing to make or delete');
      } else {
        report(done.join('. '));
      }
    },
  });
};

/**
 * tiny's own jobs, `backup`, `tidy` and `thumbnails`, for `createTinyServer()`'s `jobs`, beside an app's own: nothing
 * else does what they do. `isDev`: whether it's development, where those with an interval don't run by themselves.
 */
export const createTinyJobs = <const O extends TinyJobsOptions = TinyJobsOptions>(
  options: O | undefined,
  { isDev }: { isDev: boolean },
): TinyJobs<O> => {
  const { backup = {}, tidy = {}, thumbnails = {} }: TinyJobsOptions = options ?? {};
  const jobs = {
    backup: run(() => {
      if (backup === false) {
        return false;
      }
      return createBackup(backup.every ?? { hours: 24 }, backup.keepDays ?? 30);
    }),
    tidy: run(() => {
      if (tidy === false) {
        return false;
      }
      if (tidy.every === undefined && isDev) {
        return createTidy('start');
      }
      return createTidy(tidy.every ?? { hours: 1 });
    }),
    thumbnails: run(() => {
      if (thumbnails === false) {
        return false;
      }
      return createThumbnails(thumbnails.every ?? 'start');
    }),
  };
  // Each is `false` only if its options are
  return jobs as TinyJobs<O>;
};
