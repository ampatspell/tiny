import type { HandleClientError } from '@sveltejs/kit/hooks';
import { report } from '../_report';

/**
 * An error tiny caught and logged, and the app's `onError`, exported from `src/tiny/errors.ts`, which is given each one,
 * in the browser too: to report it, such as to Sentry.
 */
export type { CaughtError, OnError } from '@ampatspell/tiny-server/errors';

/**
 * Logs an error the app's browser code caught and carries on from, then gives it to the app's `onError`, from
 * `src/tiny/errors.ts`: `captureError({ message, error, context })`.
 */
export { report as captureError } from '../_report';

/**
 * The backend's client error hook: logs unknown errors with the page they failed to load, and gives them to the app's
 * `onError`. It doesn't log `error()`s or 404s, and leaves the page SvelteKit's defaults. An app without its own
 * `src/hooks.client.ts` gets one that exports it; one with its own exports it as `handleError`, or calls it from its own.
 */
export const handleError: HandleClientError = (caught) => {
  if (caught.kind === 'unknown') {
    const path = caught.event.url.pathname;
    report({ message: `Loading ${path} failed`, error: caught.error, context: { path } });
  }
};
