import * as Sentry from '@sentry/node';
import { styleText } from 'node:util';
import { getTarget, logDelivery, PREFIX } from './log.js';
import type { SentryCaughtError, SentryOptions } from './options.js';

export type { SentryCaughtError, SentryOptions } from './options.js';

/** `PREFIX`, in color as tiny's own scopes are, if the console shows colors. */
const prefix = [styleText('dim', PREFIX[0]), styleText('magentaBright', PREFIX[1])].join(' ');

/** Whether the server has logged that errors aren't reported: in dev, `errors.ts` runs again as modules reload. */
let isOffLogged = false;

/**
 * Whether SvelteKit is building the app: it runs `errors.ts` too, in a worker it sets this for, often without the
 * variables the app runs with. Where errors are reported to isn't logged then: it'd say nothing of the running app.
 */
const isBuilding = !!process.env.SVELTEKIT_FORK;

/**
 * An `onError` for the app's `src/tiny/errors.ts` that reports each error to Sentry, or a server that takes its events,
 * such as rustrak: on the server, with `@sentry/node`. `undefined` without a `dsn`, so that errors are only logged. Sets
 * Sentry up when first called, for errors only: no traces, sessions or client reports. Logs where errors are reported
 * to, or that they aren't, but not as the app builds, then each one reported, or that couldn't be. Export it from
 * `errors.ts`:
 *
 *   import { SENTRY_DSN } from '$app/env/public';
 *   import { reportToSentry } from '@ampatspell/tiny-sentry';
 *
 *   export const onError = reportToSentry({ dsn: SENTRY_DSN });
 */
export const reportToSentry = ({ dsn, environment, release }: SentryOptions) => {
  if (!dsn) {
    if (!isOffLogged && !isBuilding) {
      isOffLogged = true;
      console.log(`${prefix} errors are only logged, not reported: no Sentry DSN`);
    }
    return undefined;
  }
  // Once: in dev, `errors.ts` runs again as modules reload, and Sentry warns of a second `init()`. A changed `dsn` takes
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
    const client = Sentry.getClient();
    if (!isBuilding) {
      const target = getTarget(client);
      if (target) {
        console.log(`${prefix} errors are reported to ${target}`);
      } else {
        console.error(`${prefix} errors are only logged, not reported: the Sentry DSN isn't valid`);
      }
    }
    logDelivery(client, { isVerbose: true, prefix });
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
