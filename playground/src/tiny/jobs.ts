import { setTimeout } from 'node:timers/promises';
import { defineJobs, job } from '@ampatspell/tiny/jobs';
import * as v from 'valibot';

// The app's background jobs, by name: work that outlives a request
export default defineJobs(() => ({
  // Does nothing but count, to see a job run its steps, report and stop: started again, it goes on from the second it
  // was at
  countdown: job({
    schema: v.object({ seconds: v.pipe(v.number(), v.integer(), v.minValue(1)) }),
    run: async ({ signal, report, steps }, { seconds }) => {
      const wait = () => setTimeout(1000, undefined, { signal });

      await steps.run({ name: 'setup', run: wait });

      await steps.forEach({
        name: 'countdown',
        items: Array.from({ length: seconds }, (_, index) => seconds - index),
        key: (left) => `${left}`,
        run: async (left) => {
          report({ left, total: seconds });
          await wait();
        },
      });

      await steps.run({ name: 'cleanup', run: wait });
    },
  }),
}));
