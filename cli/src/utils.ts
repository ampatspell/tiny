/** Runs `cb` and returns its result: a value that takes a few statements, without a `let` or a nested ternary. */
export const run = <T>(cb: () => T) => {
  return cb();
};
