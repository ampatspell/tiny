// tiny's own background jobs, which an app adds to its own: deleting what nothing uses, and keeping thumbnails up to
// date.
import { messageOf } from '../errors.js';
import type { FilesService } from '../files/index.js';
import type { Log } from '../log.js';
import type { TinyServices } from '../index.js';
import { tidyRestores } from '../s3/restore.js';
import { run } from '../utils.js';
import { job, type JobDefinition, type JobEvery } from './define.js';

/** When tiny's own jobs run, by their name: `false` leaves one out. */
export type TinyJobsOptions = {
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
  /** Whether what backups and restores leave behind is deleted. */
  hasRestores: boolean;
  /** Logs what they did to the files. */
  logFiles: Log;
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
 * tiny's own jobs, `tidy` and `thumbnails`, for `createTinyServer()`'s `jobs`, beside an app's own: nothing else does
 * what they do. `isDev`: whether it's development, where those with an interval don't run by themselves.
 */
export const createTinyJobs = <const O extends TinyJobsOptions = TinyJobsOptions>(
  options: O | undefined,
  { isDev }: { isDev: boolean },
): TinyJobs<O> => {
  const { tidy = {}, thumbnails = {} }: TinyJobsOptions = options ?? {};
  const jobs = {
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
