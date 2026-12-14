/** Runs `cb` and returns its result: a value that takes a few statements, without a `let` or a nested ternary. */
export const run = <T>(cb: () => T) => {
  return cb();
};

/**
 * Runs `cb` now, then again `minutes` after each run ends, in the background: runs never overlap, and the timer
 * doesn't keep the process alive. `cb` handles its own errors: one it throws stops the repeating.
 */
export const repeat = (cb: () => Promise<void>, minutes: number) => {
  const next = async () => {
    await cb();
    setTimeout(
      () => {
        void next();
      },
      minutes * 60 * 1000,
    ).unref();
  };
  void next();
};
