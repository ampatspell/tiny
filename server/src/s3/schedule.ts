// Backups to S3 as the app runs: one when the latest in the bucket is old enough.
import type { createReport } from '../errors.js';
import { formatSize, logBackup } from '../log.js';
import { withTimestamp } from '../timestamps.js';
import { backUp, type BackUpOptions, type BackUpResult } from './backup.js';
import { belongsTo } from './folder.js';
import { LockedError } from './lock.js';

const HOUR_MS = 60 * 60 * 1000;

export type ScheduleOptions = Required<Pick<BackUpOptions, 'directory' | 'folder' | 'keepDays' | 'copyDatabase'>> & {
  /** Hours between backups, from the latest in the folder, whoever made it. */
  everyHours: number;
  /** Logs and reports what fails. */
  report: ReturnType<typeof createReport>;
  /** Runs a backup as one of the app's background jobs, or doesn't if the app is stopping. */
  runJob: (job: () => Promise<void>) => Promise<void>;
  /** Stops the backup that's running, and those to come, once it aborts. */
  signal: AbortSignal;
};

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

/**
 * Backs the app up when the latest backup in `folder` is `everyHours` old, now and from then on. One that fails is
 * tried again an hour later, and reported when they start failing, not each time. None is made if the folder has
 * backups of other data than this app's (`belongsTo()`): that's reported, once.
 */
export const scheduleBackups = (options: ScheduleOptions) => {
  const { directory, folder, keepDays, copyDatabase, everyHours, report, runJob, signal } = options;
  /** Why none was made the last time, if so: what's reported already. */
  let problem: 'failed' | 'foreign' | undefined;

  /** Makes a backup if it's time. Resolves to how long until it is, in milliseconds. */
  const backUpIfDue = async () => {
    const { backups } = await folder.list(signal);
    if (backups.length > 0 && !belongsTo(directory, folder)) {
      if (problem !== 'foreign') {
        problem = 'foreign';
        const message = `Not backing up to S3: ${folder.location} has backups of other data than this app's`;
        const error = new Error('Run `tiny restore` to continue from its latest, or `tiny backup` to add to them');
        report({ message, error });
      }
      return HOUR_MS;
    }
    // One made later than now is by a clock that was wrong: it'd hold up the rest
    const now = Date.now();
    const latest = backups.find((backup) => backup.date.getTime() <= now);
    const wait = latest ? latest.date.getTime() + everyHours * HOUR_MS - now : 0;
    if (wait > 0) {
      return wait;
    }
    const result = await backUp({ directory, folder, keepDays, copyDatabase, signal });
    logBackup(`backed up to S3: ${describeBackup(result)}`);
    if (result.pruneError !== undefined && !signal.aborted) {
      report({ message: 'Deleting old backups from S3 failed', error: result.pruneError });
    }
    if (problem === 'failed') {
      logBackup('backups to S3 work again');
    }
    problem = undefined;
    return everyHours * HOUR_MS;
  };

  /** As `backUpIfDue()`, reporting if it fails. */
  const attempt = async () => {
    try {
      return await backUpIfDue();
    } catch (error) {
      // Not failures: stopped, to go on at the next start, or `tiny backup` is making one
      if (signal.aborted || error instanceof LockedError) {
        return HOUR_MS;
      }
      const message = 'Backing up to S3 failed, and is tried again each hour';
      if (problem === 'failed') {
        console.error(withTimestamp(`[tiny] ${message}`), error);
      } else {
        problem = 'failed';
        report({ message, error });
      }
      return HOUR_MS;
    }
  };

  const next = async () => {
    let wait = HOUR_MS;
    await runJob(async () => {
      wait = await attempt();
    });
    if (signal.aborted) {
      return;
    }
    // At least each hour, as the bucket says what's due: `tiny backup` may have made one since, or made the folder
    // this app's
    setTimeout(
      () => {
        void next();
      },
      Math.min(wait, HOUR_MS),
    ).unref();
  };
  void next();
};
