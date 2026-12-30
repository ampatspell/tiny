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

/**
 * A time as the database has it, in UTC, in the local time zone: `2026-12-30 13:19:40` as `2026-12-30 15:19:40`.
 *
 * @internal
 */
export const formatTimestamp = (timestamp: string) => {
  const instant = Temporal.Instant.from(`${timestamp.replace(' ', 'T')}Z`);
  const local = instant.toZonedDateTimeISO(Temporal.Now.timeZoneId()).toPlainDateTime();
  return local.toString({ smallestUnit: 'second' }).replace('T', ' ');
};
