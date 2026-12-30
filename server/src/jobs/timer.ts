// The timer that the jobs' next due time is waited for with.

/**
 * The longest it waits at once. Then it's checked again, as a timer doesn't follow a clock that's set, nor a computer
 * that sleeps, and takes 24.8 days at most.
 */
const MAX_WAIT_MS = 60 * 60 * 1000;

/**
 * Calls `check` at the time it's `set()` for, or before: `check` sees what's due, and sets it again. Setting it again
 * replaces the time before. It doesn't keep the process alive.
 */
export const createTimer = (check: () => void) => {
  let timer: NodeJS.Timeout | undefined;
  let isStopped = false;

  const set = (at: Temporal.Instant) => {
    clearTimeout(timer);
    if (isStopped) {
      return;
    }
    const wait = at.epochMilliseconds - Date.now();
    timer = setTimeout(check, Math.min(Math.max(wait, 0), MAX_WAIT_MS)).unref();
  };

  /** Ends it: it can't be set from then on. */
  const stop = () => {
    isStopped = true;
    clearTimeout(timer);
  };

  return { set, stop };
};
