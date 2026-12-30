import { setTimeout } from 'node:timers/promises';
import { defineJobs, job, tiny } from '@ampatspell/tiny/jobs';
import * as v from 'valibot';

// The app's background jobs, by name: work that outlives a request
export default defineJobs(() => ({
  ...tiny({
    backup: { every: { hours: 24 }, keepDays: 30 },
    tidy: {},
    thumbnails: {},
  }),
  // Does nothing but count, to see a job run, report and stop
  countdown: job({
    schema: v.object({ seconds: v.pipe(v.number(), v.integer(), v.minValue(1)) }),
    run: async ({ signal, report }, { seconds }) => {
      for (let left = seconds; left > 0; left--) {
        report({ left, total: seconds });
        await setTimeout(1000, undefined, { signal });
      }
    },
  }),
}));
