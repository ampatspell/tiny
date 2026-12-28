# @ampatspell/tiny-sentry

Reports the errors an app catches to [Sentry](https://sentry.io), or a server that takes Sentry's events, such as
[rustrak](https://github.com/AbianS/rustrak): an `onError` for the app's `src/tiny/errors.ts`. A package of its own, so
that an app that doesn't report errors doesn't install Sentry's SDKs. `npx tiny generate sentry` installs it in an app,
and sets up both of the below.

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

What it does is logged, after `[tiny] sentry`:

| Log                                                                | When                                                                              |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `errors are reported to <host>/<project>`                          | The server starts                                                                 |
| `errors are only logged, not reported: no Sentry DSN`              | The server starts without a `dsn`                                                 |
| `errors are only logged, not reported: the Sentry DSN isn't valid` | The server starts with one Sentry can't read                                      |
| `reported error <id> to <host>/<project>`                          | The server's event was taken                                                      |
| `couldn't report error <id> to <host>/<project>: …`                | It wasn't: its status, or no response. The browser logs these too, in its console |

The first three aren't logged as the app builds, when SvelteKit runs `errors.ts` too, often without the `dsn` it runs
with.

`error()`s, such as a 403 for a user without the role, aren't errors tiny reports: they're neither logged nor sent.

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

## sentry()

`sentry(mode)`, from `@ampatspell/tiny-sentry/vite`, uploads a production build's source maps, as
[`sentrySourceMaps()`](#sentrysourcemaps) does, with `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`: from the
environment, or the `.env` files Vite reads for `mode`. They are read as the app builds, so where it builds needs them,
not where it runs. Without all three, nothing is uploaded.

```ts
// vite.config.ts
import { sentry } from '@ampatspell/tiny-sentry/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    plugins: [
      tiny(),
      sveltekit({ … }),
      sentry(mode),
    ],
  };
});
```

## sentrySourceMaps()

`sentrySourceMaps({ url, authToken, project, org })`, from `@ampatspell/tiny-sentry/vite`, are Vite's plugins that
upload a production build's source maps, so that a reported error's stack trace shows the app's code, on the server and
in the browser. They are [`@sentry/vite-plugin`](https://www.npmjs.com/package/@sentry/vite-plugin)'s, with its
telemetry off.

The DSN doesn't say where source maps go: `url` does, rustrak's server or `https://sentry.io`, with an API token of that
server (in rustrak, Settings → API Tokens) and the project's slug. rustrak has no organizations, and takes any `org`:
it is `tiny` unless given. Without `url`, `authToken` or `project` there are no plugins, and nothing is uploaded, as in
dev, which never uploads.

The plugin injects a debug id into each of the build's files, which the SDK sends with an error and the server finds
the source map by. It turns hidden source maps on, uploads them, and removes them from the build: the server's, which
SvelteKit turns on itself, stay. An upload that fails is logged, and the build goes on.

`loadSentryEnv(mode)` reads its `url`, `authToken` and `project` as `sentry()` does, such as to give it an `org` too:
`sentrySourceMaps({ ...loadSentryEnv(mode), org: 'acme' })`.
