import { describeEvery } from '@ampatspell/tiny-server';
import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { timezone } from 'virtual:tiny/timezone';
import { assertRole, getJobs, JobNotStartedError, type InvalidJob, type JobStatus } from '#lib/server/index.js';
import { ErrorCode } from '#lib/errors.js';
import type { Json } from '#lib/jobs.js';
import { run } from '#lib/utils/utils.js';

/** One of the app's background jobs in the jobs resource's list. */
export type JobSummary = {
  /** The job's id. */
  id: string;
  /** Its name in `src/tiny/jobs.ts`, or what it was, if it's gone from there. */
  name: string;
  /** How it is now. */
  status: JobStatus;
  /** What it's about; `null` if it has no props. */
  props: Json;
};

/** One of the app's background jobs, for the jobs resource's screen. */
export type JobDetails = JobSummary &
  Pick<
    InvalidJob,
    'error' | 'report' | 'isContinued' | 'every' | 'startsAt' | 'skippedAt' | 'startedAt' | 'endedAt'
  > & {
    /** Its `every` for people, a time of day with the app's time zone; `null` if it has none. */
    runs: string | null;
  };

/** A job as the service gives it, whichever it is: `Tiny.Jobs` types each by its own props. */
type AnyJob = Omit<JobDetails, 'props' | 'runs'> & { props?: Json };

const toSummary = ({ id, name, status, props = null }: AnyJob): JobSummary => {
  return { id, name, status, props };
};

const toDetails = (job: AnyJob): JobDetails => {
  const { error, report, isContinued, every, startsAt, skippedAt, startedAt, endedAt } = job;
  const runs = run(() => {
    if (every === null) {
      return null;
    }
    return describeEvery(every, timezone ?? Temporal.Now.timeZoneId());
  });
  return { ...toSummary(job), error, report, isContinued, every, runs, startsAt, skippedAt, startedAt, endedAt };
};

/** The app's background jobs, for the jobs resource's list: those running first, then those scheduled. */
export const getJobList = query(async () => {
  await assertRole('admin');
  const jobs: AnyJob[] = await getJobs().list();
  return jobs.map(toSummary);
});

/** One of the app's background jobs by its id, for the jobs resource's screen. */
export const getJob = query(v.string(), async (id) => {
  await assertRole('admin');
  const job: AnyJob | undefined = await getJobs().byId(id);
  if (!job) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return toDetails(job);
});

const refreshJob = (id: string) => {
  void getJobList().refresh();
  void getJob(id).refresh();
};

/** Starts a job again by its id. Rejects with a 409, whose `reason` says why, if it can't be started. */
export const startJobAgain = command(v.string(), async (id) => {
  await assertRole('admin');
  try {
    const started = await getJobs().start(id);
    if (!started) {
      error(404, 'Not found', { code: ErrorCode.notFound });
    }
    if (started.status === 'stopping') {
      error(409, 'Not started', { code: ErrorCode.jobNotStarted, reason: 'The app is shutting down' });
    }
  } catch (err) {
    if (err instanceof JobNotStartedError) {
      error(409, 'Not started', { code: ErrorCode.jobNotStarted, reason: err.reason });
    }
    throw err;
  }
  refreshJob(id);
});

/** Asks a job to stop, by its id, or cancels its next run. Nothing happens if there's neither. */
export const cancelJob = command(v.string(), async (id) => {
  await assertRole('admin');
  await getJobs().cancel(id);
  refreshJob(id);
});

/** Deletes a job by its id. Rejects with a 409, whose `reason` says why, if it's running or has an `every`. */
export const deleteJob = command(v.string(), async (id) => {
  await assertRole('admin');
  const jobs = getJobs();
  const isDeleted = await jobs.destroy(id);
  const job: AnyJob | undefined = await jobs.byId(id);
  if (!isDeleted && job) {
    const reason = run(() => {
      if (job.every !== null) {
        return 'It runs by itself';
      }
      return "It's running";
    });
    error(409, 'Not deleted', { reason });
  }
  void getJobList().refresh();
});
