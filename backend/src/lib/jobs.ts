import {
  createTinyJobs,
  type JobDefinition as ServerJobDefinition,
  type Json,
  type TinyJobs,
  type TinyJobsOptions,
} from '@ampatspell/tiny-server';
import { dev } from '$app/env';
import type { Any } from '#lib/utils/utils.js';
// Only its types: the app's `jobs.ts` imports this module, and the backend's server module loads that one
import type { Services } from './server/index';

export type {
  AfterCrash,
  JobDay,
  JobDuration,
  JobEvery,
  JobInterval,
  JobTime,
  JobTools,
  Json,
  Steps,
  TimeOfDay,
  TinyJobs,
  TinyJobsOptions,
} from '@ampatspell/tiny-server';

/**
 * One of the app's background jobs, as `job()` takes and returns it: `JobDefinition` of `@ampatspell/tiny-server`, given
 * the app's services. `P`: its props, what its `schema` gives, `undefined` without one.
 */
export type JobDefinition<P extends Json | undefined = undefined> = ServerJobDefinition<P, Services>;

/**
 * Defines a background job: what it runs, given the services, a `signal` that aborts once it's to stop, `report()`,
 * which says how it's doing, `steps`, which it doesn't do again once they're done, and its props, typed by its
 * `schema`.
 */
// `NoInfer`: `defineJobs()` takes jobs of any props, which one without a schema would take on as its own
export const job = <P extends Json | undefined = undefined>(
  definition: JobDefinition<P>,
): JobDefinition<NoInfer<P>> => {
  return definition;
};

/**
 * tiny's own background jobs, for `defineJobs()`, each by its name:
 *
 *   export default defineJobs(() => ({
 *     ...tiny(),
 *     sendPost: job({ … }),
 *   }));
 *
 * - `backup` backs the app up to S3, if a bucket is set: each 24 hours, but in development. It deletes backups older
 *   than its `keepDays`, 30 without it.
 * - `tidy` deletes the files that nothing has, jobs that were done a week ago, and what backups and restores leave
 *   behind: each hour, and in development once as the app starts.
 * - `thumbnails` makes the images' missing thumbnails, and deletes those that are no longer defined: once each time the
 *   app starts.
 *
 * Nothing else does what they do. Each takes an `every`, `tiny({ backup: { every: { day: '03:00' } } })`, and `false`
 * leaves it out: `tiny({ thumbnails: false })`. An app without a `src/tiny/jobs.ts` has them all.
 */
export const tiny = <const O extends TinyJobsOptions = TinyJobsOptions>(options?: O): TinyJobs<O> => {
  return createTinyJobs(options, { isDev: dev });
};

/**
 * The app's background jobs, by the names `startJob()` from `@ampatspell/tiny/server` starts them by. The default export
 * of `src/tiny/jobs.ts`:
 *
 *   import { defineJobs, job, tiny } from '@ampatspell/tiny/jobs';
 *   import * as v from 'valibot';
 *
 *   export default defineJobs(() => ({
 *     ...tiny(),
 *     sendPost: job({
 *       schema: v.object({ id: v.string() }),
 *       run: async ({ signal, database, events }, { id }) => { … },
 *     }),
 *   }));
 *
 * A job has what it needs from its services, as `getDatabase()` and the others need a request. Without the file, the app
 * has tiny's own, `tiny()`.
 */
export const defineJobs = <J extends Record<string, ServerJobDefinition<Any, Any> | false>>(cb: () => J) => {
  return cb();
};
