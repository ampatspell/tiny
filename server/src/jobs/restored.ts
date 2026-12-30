// The jobs in a backup that's restored: they're as they were when it was made, and may have finished since.
import SQLite from 'better-sqlite3';
import { nowToTimestamp } from '../database/sql.js';
import { hasTable } from '../s3/contents.js';
import { run } from '../utils.js';
import type { JobDefinition, JobEvery } from './define.js';
import { isInterval } from './due.js';
import type { JobDefinitions } from './index.js';

/** What of a job's row says whether it runs by itself, as the database has it. */
type RestoredRow = {
  id: string;
  name: string;
  props: string;
  status: string;
  error: string | null;
  starts_at: string | null;
  counted_from: string | null;
  ended_at: string | null;
};

/** Whether `every` is a time of day, which isn't made up for after a restore. */
const isTimeOfDay = (every: JobEvery | undefined) => {
  return every !== undefined && every !== 'start' && !isInterval(every);
};

/** Whether the job of `row` waits for the `at` it was started with, given its `every` now. */
const isWaiting = ({ status, starts_at }: RestoredRow, every: JobEvery | undefined) => {
  return status === 'scheduled' && starts_at !== null && (every === undefined || every === 'start');
};

/**
 * Has the jobs in the database `file`, which is about to take the app's place, not run again by themselves: what they
 * do may have been done since, such as an email sent. One that ran, or was `waiting` to go on, is `stopped`, and one
 * that waited for its `at` or its `retry` is `cancelled`. Those with an `every` go on by it: one at a time of day from
 * now on, and one with an interval at once, if it's due. Returns how many of the others it stopped or cancelled. Doing
 * it twice changes nothing more.
 */
export const stopRestoredJobs = (file: string, jobs: JobDefinitions) => {
  const now = nowToTimestamp();

  const definitionOf = (name: string): JobDefinition | undefined => {
    if (Object.hasOwn(jobs, name)) {
      return jobs[name] || undefined;
    }
  };

  const everyOf = ({ name, props }: RestoredRow) => {
    // One with props is from before the job had it
    if (props === 'null') {
      return definitionOf(name)?.every;
    }
  };

  /** `row` as it's to be: itself, if it can stay as it is. */
  const toRestored = (row: RestoredRow): RestoredRow => {
    const every = everyOf(row);
    const hasRetry = definitionOf(row.name)?.retry !== undefined;
    if (isWaiting(row, every)) {
      return { ...row, status: 'cancelled', starts_at: null };
    }
    if (row.status === 'running' || row.status === 'waiting') {
      // One that was failing would be tried again
      const status = run(() => {
        if (hasRetry && row.error !== null) {
          return 'cancelled';
        }
        return 'stopped';
      });
      return { ...row, status, starts_at: null, ended_at: now };
    }
    const isRetried = row.status === 'failed' && row.starts_at !== null;
    const isCutShort = row.status === 'stopped' && row.error !== null;
    if (hasRetry && (isRetried || isCutShort)) {
      return { ...row, status: 'cancelled', starts_at: null };
    }
    return row;
  };

  const sqlite = new SQLite(file, { fileMustExist: true });
  try {
    if (!hasTable(sqlite, 'jobs')) {
      return 0;
    }
    const update = sqlite.prepare(
      'update jobs set status = @status, starts_at = @starts_at, ended_at = @ended_at, counted_from = @counted_from ' +
        'where id = @id',
    );
    const updateAll = sqlite.transaction(() => {
      let count = 0;
      const rows = sqlite
        .prepare('select id, name, props, status, error, starts_at, counted_from, ended_at from jobs')
        .all() as RestoredRow[];
      for (const row of rows) {
        const every = everyOf(row);
        const restored = toRestored(row);
        if (isTimeOfDay(every) && (row.counted_from === null || row.counted_from < now)) {
          // Later than now, it's a run that was skipped, which still is
          update.run({ ...restored, counted_from: now });
        } else if (restored !== row) {
          update.run(restored);
        }
        if (restored !== row && every === undefined) {
          count++;
        }
      }
      return count;
    });
    return updateAll();
  } finally {
    sqlite.close();
  }
};
