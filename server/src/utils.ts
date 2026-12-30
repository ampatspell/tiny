import { setTimeout as sleep } from 'node:timers/promises';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

/** Runs `cb` and returns its result: a value that takes a few statements, without a `let` or a nested ternary. */
export const run = <T>(cb: () => T) => {
  return cb();
};

/**
 * Runs `cb` now, then again `minutes` after each run ends, in the background, until `signal` aborts: runs never overlap,
 * and the timer doesn't keep the process alive. `cb` handles its own errors: one it throws stops the repeating.
 */
export const repeat = (cb: () => Promise<void>, minutes: number, signal: AbortSignal) => {
  const next = async () => {
    while (!signal.aborted) {
      await cb();
      try {
        await sleep(minutes * 60 * 1000, undefined, { signal, ref: false });
      } catch {
        // Aborted
        return;
      }
    }
  };
  void next();
};

/**
 * `value` as JSON with each object's keys sorted, so that values that are the same but for the order of their keys are
 * the same text. `undefined` is `null`.
 */
export const toStableJson = (value: unknown) => {
  const sortKeys = (_key: string, value: unknown) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return value;
    }
    const object = value as Record<string, unknown>;
    // `sort()` goes by their code units, not by a locale, whose order can change
    const keys = Object.keys(object).sort();
    return Object.fromEntries(keys.map((key) => [key, object[key]]));
  };
  return JSON.stringify(value ?? null, sortKeys);
};

/** Runs `fn` for each of `items`, `limit` at a time. Once one rejects, no more are started, and it rejects with that. */
export const forEachOf = async <T>(items: Iterable<T>, limit: number, fn: (item: T) => Promise<void>) => {
  // Shared by the workers, so each takes the next one
  const iterator = items[Symbol.iterator]();
  let isFailed = false;
  const work = async () => {
    for (let next = iterator.next(); !next.done && !isFailed; next = iterator.next()) {
      try {
        await fn(next.value);
      } catch (error) {
        isFailed = true;
        throw error;
      }
    }
  };
  const results = await Promise.allSettled(Array.from({ length: limit }, work));
  for (const result of results) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
  }
};
