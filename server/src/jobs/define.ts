// What an app's background jobs are defined with: their props, what they run, and what of a failure is reported.
import type { GenericSchema } from 'valibot';
import type { CaughtError } from '../errors.js';
import type { TinyServices } from '../index.js';
import type { Any } from '../utils.js';
import type { Steps } from './steps.js';

/**
 * What can be kept as JSON and read back the same: not a `Date`, a `Map` or a class of an app's own. A key that's
 * `undefined` is left out.
 */
export type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json | undefined };

/** What a job is given beside the services. */
export type JobTools = {
  /**
   * Aborts once the job is to stop: the app is asked to shut down, the job is cancelled or its `timeout` is up. The
   * database is open until the job has ended, so check it between steps, and return.
   */
  signal: AbortSignal;
  /**
   * Says how the job is doing, for the admin to show: a line of text, or anything that's JSON, such as
   * `{ sent: 12, total: 50 }`. Only the latest is kept, and it stays once the job has ended.
   * It isn't awaited, and can be called for each item of a list: it's saved once a second at most.
   */
  report: (report: Json) => void;
  /** What it does in named steps: those that are done are skipped as it runs again after it failed or was cut short. */
  steps: Steps;
};

type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type Hour = `${0 | 1}${Digit}` | `2${0 | 1 | 2 | 3}`;
type Minute = `${0 | 1 | 2 | 3 | 4 | 5}${Digit}`;

/** A time of day, `00:00` to `23:59`. */
export type TimeOfDay = `${Hour}:${Minute}`;

/** How long something of a job's takes: `{ hours: 1 }`, `{ minutes: 5 }`, or both, one after the other. */
export type JobDuration = { hours: number; minutes?: number } | { minutes: number; hours?: number };

/** The day a job runs on: each `day`, or a day of the week. */
export type JobDay = 'day' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** How long there is from the start of one run of a job to the next's: `{ hours: 24 }`, `{ minutes: 15 }`. */
export type JobInterval = JobDuration & { [K in JobDay]?: never };

/**
 * When a job runs, in the app's time zone: each day at a time, `{ day: '07:00' }`, or each week, `{ monday: '07:00' }`. Of
 * one day or weekday only.
 */
// Each has the others, `hours` and `minutes` as `never`: a union alone would take two of them
export type JobTime = {
  [K in JobDay]: { [P in K]: TimeOfDay } & { [P in Exclude<JobDay, K> | 'hours' | 'minutes']?: never };
}[JobDay];

/** When a job runs by itself: by an interval, at a time of day, or once each time the app starts. */
export type JobEvery = JobInterval | JobTime | 'start';

/**
 * A background job, as `job()` takes and returns it. `P`: its props, what its `schema` gives, `undefined` without one.
 * `S`: the services it's given, the server's or an app's. `I`: the props it's started with, what its `schema` takes.
 */
export type JobDefinition<P extends Json | undefined = undefined, S extends object = TinyServices, I = P> = {
  /**
   * The props it's started with, which say what it's about, such as a post's `id`: a job with the same name and the same
   * props is the same job. What it gives is kept as JSON, and parsed again when it's read, so parsing that has to give
   * the same. A prop with a default, `v.optional(v.boolean(), false)`, can be left out as it's started. Without a
   * schema, the job has no props.
   */
  schema?: GenericSchema<I, P & Json>;
  /**
   * When it runs by itself, for a job without props:
   *
   * - `{ hours: 24 }` or `{ minutes: 15 }`, from a minute to a year: that long after its last run started, and the
   *   first time at once, as the app starts with it;
   * - `{ day: '07:00' }` or `{ monday: '07:00' }`: at that time, in the app's time zone, each day or on that weekday;
   * - `'start'`: once each time the app starts.
   *
   * Its runs never overlap: one that's due while the last still runs starts once that has ended. If the app was down at
   * the time, it runs once as the app starts, however many it missed. Without it, or between its runs, `startJob()`
   * runs the job.
   */
  every?: [P] extends [undefined] ? JobEvery : never;
  /**
   * How long it may run, such as `{ minutes: 5 }`, up to 24 days: then its `signal` aborts, and it has failed. One
   * that ignores its `signal` runs on, but its failure is reported as the time is up. Without it, a job that waits for
   * an answer that never comes runs until the app restarts.
   */
  timeout?: JobDuration;
  /**
   * How long after it has failed it runs again by itself, such as `{ hours: 1 }`, from a minute to a year: until it's
   * `done` or cancelled, over restarts too. One with an `every` runs when that's due, if it's sooner. It skips the
   * `steps` that are done, and does the rest again, so that has to be safe. Without it, one that failed is only
   * started by hand, or by its `every`.
   */
  retry?: JobDuration;
  /**
   * Whether it runs again by itself as the app starts, if it was cut short as the app stopped or crashed, or was
   * started as it was stopping. It skips the `steps` that are done, and does the rest again, so that has to be safe.
   * Not once the app has crashed three times in a row while it ran. Without it, it's `stopped`, until it's started by
   * hand or is due by its `every`. @default false
   */
  isResumed?: boolean;
  /**
   * What its failure is reported with to `onError`, beside its name, such as `{ postId: id }`. The props aren't by
   * themselves, as they can have what shouldn't get to an error tracker. It's reported once, until the job has worked
   * again.
   */
  context?: (props: NoInfer<P>) => NonNullable<CaughtError['context']>;
  /** The work, given the services, a `signal`, `report()` and the props. The job has failed if it rejects. */
  run: (services: S & JobTools, props: NoInfer<P>) => Promise<void>;
};

/**
 * Defines a job, with the props of what it runs typed by its `schema`:
 *
 *   job({
 *     schema: v.object({ id: v.string() }),
 *     run: async ({ signal, database }, { id }) => { … },
 *   })
 */
// `NoInfer`: `defineJobs()` takes jobs of any props, which one without a schema would take on as its own
export const job = <P extends Json | undefined = undefined, I = P>(
  definition: JobDefinition<P, TinyServices, I>,
): JobDefinition<NoInfer<P>, TinyServices, NoInfer<I>> => {
  return definition;
};

/**
 * Defines the jobs, by the names they're started by:
 *
 *   defineJobs(() => ({
 *     sendPost: job({ … }),
 *   }))
 */
export const defineJobs = <J extends Record<string, JobDefinition<Any, Any>>>(cb: () => J) => {
  return cb();
};
