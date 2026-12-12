import { createSubscriber } from 'svelte/reactivity';
import { run } from './utils';

/**
 * A clock that ticks every `interval` milliseconds, a second if left out, from the next whole second on, without
 * drifting: calling what it returns, in a `$derived` or an effect, runs it again on each tick, while it's read. For a
 * value read from the time:
 *
 *   const subscribe = createClock();
 *   const getToday = () => {
 *     subscribe();
 *     return Temporal.Now.plainDateISO().toJSON();
 *   };
 */
export const createClock = (interval = 1000) => {
  return createSubscriber((update) => {
    // The next whole second: its first tick, the others a whole `interval` after it
    const start = Math.ceil(Date.now() / 1000) * 1000;
    let id: ReturnType<typeof setTimeout>;
    // Each until its own tick, from `start`, so that it doesn't drift
    const schedule = () => {
      const elapsed = Date.now() - start;
      const delay = run(() => {
        if (elapsed < 0) {
          return -elapsed;
        }
        return interval - (elapsed % interval);
      });
      id = setTimeout(() => {
        update();
        schedule();
      }, delay);
    };
    schedule();
    return () => {
      clearTimeout(id);
    };
  });
};
