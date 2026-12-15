import { createReport, type CaughtError, type OnError } from '@ampatspell/tiny-server/errors';
import { client as module } from 'virtual:tiny/client';

/** The hooks the backend calls in the browser, those `src/tiny/client.ts` exports. */
type Hooks = {
  onError?: OnError;
};

/**
 * The hooks the app's `src/tiny/client.ts` exports, in the browser: none on the server, where it isn't loaded. Read
 * when called, as that file may import the backend too.
 */
export const hooks = module as Hooks;

/** Logs an error the backend caught in the browser, then gives it to the app's `onError`. */
export const report = createReport((caught: CaughtError) => {
  return hooks.onError?.(caught);
});
