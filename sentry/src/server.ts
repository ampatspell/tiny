import * as Sentry from '@sentry/node';
import type { SentryCaughtError, SentryOptions } from './options.js';

export type { SentryCaughtError, SentryOptions } from './options.js';

/**
 * An `onError` for the app's `src/tiny/config.ts` that reports each error to Sentry, or a server that takes its events,
 * such as rustrak: on the server, with `@sentry/node`. `undefined` without a `dsn`, so that errors are only logged. Sets
 * Sentry up when first called, for errors only: no traces, sessions or client reports. Give it to `defineTiny()`:
 *
 *   import { SENTRY_DSN } from '$app/env/public';
 *   import { reportToSentry } from '@ampatspell/tiny-sentry';
 *
 *   export default defineTiny({ onError: reportToSentry({ dsn: SENTRY_DSN }) });
 */
export const reportToSentry = ({ dsn, environment, release }: SentryOptions) => {
  if (!dsn) {
    return undefined;
  }
  // Once: in dev, `config.ts` runs again as modules reload, and Sentry warns of a second `init()`. A changed `dsn` takes
  // a restart
  if (!Sentry.isInitialized()) {
    Sentry.init({
      dsn,
      environment,
      release,
      sendClientReports: false,
      integrations: (defaults) => {
        const kept = defaults.filter((integration) => {
          return integration.name !== 'ProcessSession' && integration.name !== 'Http';
        });
        return [...kept, Sentry.httpIntegration({ sessions: false })];
      },
    });
  }
  return ({ message, error, context }: SentryCaughtError) => {
    // What isn't an `Error`, such as a remote function's invalid arguments, is reported by its message
    if (error instanceof Error) {
      Sentry.captureException(error, { tags: context, extra: { message } });
    } else {
      Sentry.captureMessage(message, { level: 'error', tags: context, extra: { error } });
    }
  };
};
