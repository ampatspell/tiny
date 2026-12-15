import * as Sentry from '@sentry/browser';
import type { SentryCaughtError, SentryOptions } from './options.js';

export type { SentryCaughtError, SentryOptions } from './options.js';

/**
 * `reportToSentry()` in the browser, with `@sentry/browser`, where bundlers take it from (the `browser` condition):
 * as `server.ts`'s, with the same options.
 */
export const reportToSentry = ({ dsn, environment, release }: SentryOptions) => {
  if (!dsn) {
    return undefined;
  }
  // Once: in dev, `errors.ts` runs again as modules reload, and Sentry warns of a second `init()`. A changed `dsn` takes
  // a reload
  if (!Sentry.isInitialized()) {
    Sentry.init({
      dsn,
      environment,
      release,
      sendClientReports: false,
      integrations: (defaults) => {
        return defaults.filter((integration) => {
          return integration.name !== 'BrowserSession';
        });
      },
    });
  }
  return ({ message, error, context }: SentryCaughtError) => {
    // What isn't an `Error` is reported by its message
    if (error instanceof Error) {
      Sentry.captureException(error, { tags: context, extra: { message } });
    } else {
      Sentry.captureMessage(message, { level: 'error', tags: context, extra: { error } });
    }
  };
};
