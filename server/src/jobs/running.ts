// The jobs that this process runs, on `globalThis`, where they outlive a reload in dev.

/** A job that runs, or waits to: what stops it, and when it has ended. */
type Running = { controller: AbortController; ended: Promise<void> };

/**
 * The jobs this process runs, by their database's file, and then by id. In dev, a reload opens another server while a job
 * may still run in the one before: the new one finds it here. Not in this module's own state, which a reload may make
 * another of.
 */
const runningByFile = ((globalThis as Record<symbol, unknown>)[Symbol.for('@ampatspell/tiny-server/jobs')] ??=
  new Map()) as Map<string, Map<string, Running>>;

/** The jobs that run on the database `file`, by id. */
const runningIn = (file: string) => {
  const found = runningByFile.get(file);
  if (found) {
    return found;
  }
  const running = new Map<string, Running>();
  if (file === ':memory:') {
    // Each is a database of its own
    return running;
  }
  runningByFile.set(file, running);
  return running;
};

/**
 * The jobs that run on the database `file`: those started here, and in dev also those that still run in the server
 * before a reload.
 */
export const createRunning = (file: string) => {
  const running = runningIn(file);
  /** Those started here. */
  const own = new Set<Running>();

  /**
   * Runs `run` in the background as the job with `id`, once the run before it has ended, given what aborts it. `run`
   * handles its own errors.
   */
  const add = (id: string, run: (controller: AbortController) => Promise<void>) => {
    const controller = new AbortController();
    const previous = running.get(id);
    const runNext = async () => {
      // It may have saved that it ended, but not be gone from `running` yet
      await previous?.ended;
      await run(controller);
    };
    const entry = { controller, ended: runNext() };
    running.set(id, entry);
    own.add(entry);
    void entry.ended.then(() => {
      own.delete(entry);
      if (running.get(id) === entry) {
        running.delete(id);
      }
    });
  };

  /** Aborts the job with `id`, if it runs. */
  const abort = (id: string) => {
    running.get(id)?.controller.abort();
  };

  /** Resolves once the job with `id` has ended, at once if it doesn't run. */
  const endedById = async (id: string) => {
    await running.get(id)?.ended;
  };

  /** The ids of all that run. */
  const ids = () => {
    return [...running.keys()];
  };

  /** Resolves once those started here have ended, and those that they start meanwhile. */
  const ended = async () => {
    while (own.size > 0) {
      await Promise.all([...own].map(({ ended }) => ended));
    }
  };

  return { add, abort, endedById, ids, ended };
};
