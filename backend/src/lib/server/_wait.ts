// Throws if imported on the client
import '$app/server';
import { onRestartRequest } from '@ampatspell/tiny-server';
import { report } from '../_report';

/** What asks the app to shut down: Docker stopping its container, and Ctrl+C. */
export const SIGNALS = ['SIGTERM', 'SIGINT'] as const;

/** How long until it's tried again by itself: for what passes, such as a locked database or a full disk. */
const RETRY_AFTER_MS = 60 * 1000;

/** Resolves once `tiny restore` asks for a restart of the app on `directory`, or in a minute. Keeps the process alive. */
const restartOrRetry = (directory: string) => {
  return new Promise<void>((resolve) => {
    const done = () => {
      stopLooking();
      clearTimeout(timer);
      resolve();
    };
    const stopLooking = onRestartRequest(directory, done, { isAlive: true });
    const timer = setTimeout(done, RETRY_AFTER_MS);
  });
};

/** `error` and its causes, as text: to tell one from another. */
const describe = (error: unknown): string => {
  if (error instanceof Error && error.cause !== undefined) {
    return `${error.message}: ${describe(error.cause)}`;
  }
  return String(error);
};

/**
 * Resolves to what `open` does, once it does: until then, the app isn't listening, but its container stays up, so that
 * `tiny restore` can be run in it. Each error is reported once. It exits when it's asked to shut down, as nothing else
 * listens for that yet.
 */
export const waitUntilOpen = async <T>(directory: string, open: () => Promise<T>) => {
  const exit = () => {
    process.exit(0);
  };
  for (const signal of SIGNALS) {
    process.on(signal, exit);
  }
  let reported: string | undefined;
  try {
    for (;;) {
      try {
        return await open();
      } catch (error) {
        const description = describe(error);
        if (description !== reported) {
          reported = description;
          const message = "The app can't start: it tries again each minute, or once `tiny restore` has a backup ready";
          report({ message, error });
        }
      }
      await restartOrRetry(directory);
    }
  } finally {
    for (const signal of SIGNALS) {
      process.off(signal, exit);
    }
  }
};
