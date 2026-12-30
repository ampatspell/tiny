// Errors tiny catches and carries on from, such as a background job's: logged, then given to the app's `onError`. No
// Node in it: the backend's browser code reports with it too.
import { withTimestamp } from './timestamps.js';

/** An error tiny caught and logged: what `onError` is given. */
export type CaughtError = {
  /** What failed, as logged after `[tiny]`: `Deleting unused files failed`. */
  message: string;
  /** What was thrown. */
  error: unknown;
  /** What it failed for, such as `{ fileId }`: to tell one failure from another. */
  context?: Record<string, string>;
};

/**
 * Called with each error tiny catches and carries on from, once it's logged: to report it, such as to Sentry. Nothing
 * waits for it, and its own error is only logged.
 */
export type OnError = (caught: CaughtError) => void | Promise<void>;

/** The message of what was thrown, which can be anything. */
export const messageOf = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

/** A function that logs each error tiny caught with `console.error`, then gives it to `onError`, if there is one. */
export const createReport = (onError: OnError | undefined) => {
  return (caught: CaughtError) => {
    console.error(withTimestamp(`[tiny] ${caught.message}`), caught.error);
    if (!onError) {
      return;
    }
    // Async, so that one that throws rejects instead, and is logged with the ones that reject
    void (async () => {
      await onError(caught);
    })().catch((error: unknown) => {
      console.error(withTimestamp('[tiny] onError failed'), error);
    });
  };
};
