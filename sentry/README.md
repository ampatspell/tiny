# @ampatspell/tiny-sentry

Reports the errors an app catches to [Sentry](https://sentry.io), or a server that takes Sentry's events, such as
[rustrak](https://github.com/AbianS/rustrak): an `onError` for the app's `src/tiny/errors.ts`. A package of its own, so
that an app that doesn't report errors doesn't install Sentry's SDKs.

## reportToSentry()

`reportToSentry({ dsn, environment, release })` sets Sentry up, and is an `onError` that reports each error tiny gives
it, `{ message, error, context }`: an `Error` as an exception, anything else, such as a remote function's invalid
arguments, as a message. `context` becomes the event's tags, and `message`, what failed as tiny logged it, an extra.

`errors.ts` runs on the server and in the browser, and so does `reportToSentry()`: with `@sentry/node` on the server,
and `@sentry/browser` in the browser, which the app's bundler takes from the package's `browser` export condition.

Without a `dsn` it is `undefined`, as if the app exported no `onError`: errors are only logged. Sentry is set up on the
first call only: in dev, `errors.ts` runs again as modules reload, so a changed `dsn` takes a restart. It reports errors
only: no traces, sessions or client reports, which rustrak doesn't take. Errors nothing catches, such as an unhandled
rejection on the server or an uncaught error in the browser, are reported by the SDK itself.

The browser posts its events to the DSN's server: the DSN is public, and that server has to take requests from the
app's origin.

```ts
// src/env.ts
SENTRY_DSN: { description: '…', public: true, schema: optional },
```

```ts
// src/tiny/errors.ts
import { dev } from '$app/env';
import { SENTRY_DSN } from '$app/env/public';
import { reportToSentry } from '@ampatspell/tiny-sentry';

export const onError = reportToSentry({ dsn: SENTRY_DSN, environment: dev ? 'development' : 'production' });
```

It doesn't import `@ampatspell/tiny`, so it can be called at `errors.ts`'s top level.
