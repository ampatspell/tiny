import type { JobDefinition as ServerJobDefinition, Json } from '@ampatspell/tiny-server';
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
} from '@ampatspell/tiny-server';

/**
 * One of the app's background jobs, as `job()` takes and returns it: `JobDefinition` of `@ampatspell/tiny-server`, given
 * the app's services. `P`: its props, what its `schema` gives, `undefined` without one. `I`: the props it's started
 * with, what its `schema` takes.
 */
export type JobDefinition<P extends Json | undefined = undefined, I = P> = ServerJobDefinition<P, Services, I>;

/**
 * Defines a background job: what it runs, given the services, a `signal` that aborts once it's to stop, `report()`,
 * which says how it's doing, `steps`, which it doesn't do again once they're done, and its props, typed by its
 * `schema`.
 */
// `NoInfer`: `defineJobs()` takes jobs of any props, which one without a schema would take on as its own
export const job = <P extends Json | undefined = undefined, I = P>(
  definition: JobDefinition<P, I>,
): JobDefinition<NoInfer<P>, NoInfer<I>> => {
  return definition;
};

/**
 * The app's background jobs, by the names `startJob()` from `@ampatspell/tiny/server` starts them by. The default export
 * of `src/tiny/jobs.ts`:
 *
 *   import { defineJobs, job } from '@ampatspell/tiny/jobs';
 *   import * as v from 'valibot';
 *
 *   export default defineJobs(() => ({
 *     sendPost: job({
 *       schema: v.object({ id: v.string() }),
 *       run: async ({ signal, database, events }, { id }) => { … },
 *     }),
 *   }));
 *
 * A job has what it needs from its services, as `getDatabase()` and the others need a request. Tiny adds its own,
 * `backup`, `tidy` and `thumbnails`: a job of the app's can't have one of those names.
 */
export const defineJobs = <J extends Record<string, ServerJobDefinition<Any, Any>>>(cb: () => J) => {
  return cb();
};
