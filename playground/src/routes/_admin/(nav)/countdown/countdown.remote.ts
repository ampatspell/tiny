import { command } from '$app/server';
import { assertRole, startJob } from '@ampatspell/tiny/server';
import * as v from 'valibot';

/** Starts the `countdown` job, for an admin, unless it runs already with as many seconds. Gives its `id` either way. */
export const startCountdown = command(
  v.object({ seconds: v.pipe(v.number(), v.integer(), v.minValue(1)) }),
  async ({ seconds }) => {
    await assertRole('admin');
    const { id } = await startJob({ name: 'countdown', props: { seconds } });
    return { id };
  },
);
