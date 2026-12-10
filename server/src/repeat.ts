/**
 * Runs `run` now, then again `minutes` after each run ends, in the background: runs never overlap, and the timer
 * doesn't keep the process alive. `run` handles its own errors: one it throws stops the repeating.
 */
export function repeat(run: () => Promise<void>, minutes: number) {
  const next = async () => {
    await run();
    setTimeout(
      () => {
        void next();
      },
      minutes * 60 * 1000,
    ).unref();
  };
  void next();
}
