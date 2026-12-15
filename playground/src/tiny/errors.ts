// What the app reports the errors it catches with: the backend loads it on the server and in the browser, and calls the
// hooks it exports, by name: `onError`, below. The browser loads it too, so it may not hold secrets.

import { dev } from '$app/env';
import { SENTRY_DSN } from '$app/env/public';
import { reportToSentry } from '@ampatspell/tiny-sentry';

console.log('sentry', SENTRY_DSN);

/**
 * Reports the errors tiny and the app catch to `SENTRY_DSN`, declared in `src/env.ts`: Sentry's, or rustrak's. Without
 * it, they're only logged.
 */
export const onError = reportToSentry({
  dsn: SENTRY_DSN,
  environment: dev ? 'development' : 'production',
});
