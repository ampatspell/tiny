# Server and errors modules

`src/tiny/server.ts` and `src/tiny/errors.ts`: what the app's server code shares, and what it reports errors with,
each with the hooks tiny calls.

## Server module

`src/tiny/server.ts` is a plain module, for what the app's server code shares, such as an API client with its key.
`getServer()` from `@ampatspell/tiny/server` gives all its exports, typed with them once `src/tiny/tiny.d.ts` registers
it, or `{}` if the app has none. Call it inside a function, not at a module's top level, where `server.ts` may not have
loaded yet. Only server code may import it: the Vite plugin fails the load if the browser's code does, so it may hold
secrets.

```ts
// src/tiny/server.ts
import { env } from '$env/dynamic/private';
import { createClient } from 'some-api';

export const api = createClient(env.API_KEY);
```

```ts
import { getServer } from '@ampatspell/tiny/server';

await getServer().api.fetch(…);
```

### Hooks

The backend calls the hooks `src/tiny/server.ts` exports, by name, as SvelteKit calls `hooks.server.ts`'s:

| Export         | Type           | When                                              |
| -------------- | -------------- | ------------------------------------------------- |
| `onSignedUp`   | `OnSignedUp`   | A user has signed up themselves, and is signed in |
| `deliverEmail` | `DeliverEmail` | `sendEmail()` has rendered an email               |

Their types are exported from `@ampatspell/tiny/server`, to type them with, as below. They are:

```ts
type OnSignedUp = (signedUp: {
  user: User; // who signed up, signed in: `id`, `email`, `fullName`, `role`, …
  event: RequestEvent; // SvelteKit's, of the request they signed up with: its `url` for links back to the app
}) => void | Promise<void>;

type DeliverEmail = (email: {
  // Who it's to, as `sendEmail()` was given, less any address at `example.com`, and in dev, any not in `devEmails`
  to: string | string[];
  subject: string;
  html: string; // with its CSS inlined
  text: string;
}) => void | Promise<void>;
```

An export that's `undefined`, such as `deliverWithResend()`'s without its settings, is as if there were none. One that's
neither, such as `export const onSignedUp = {}`, stops `getTiny()`, so the app doesn't start. Typing it, as
`onSignedUp` below, has the type check catch it first.

Beside `deliverEmail`, the file can export `devEmails`, a list of
[who is sent emails in dev](emails.md#who-gets-emails-in-dev). It isn't a hook, but the app doesn't start with a wrong
one either.

Signing up waits for `onSignedUp`. If it throws, the error is logged and the user is signed up anyway. Users an admin
adds don't call it.

The backend loads `server.ts`, and `server.ts` imports the backend: it uses what it imports from
`@ampatspell/tiny/server` inside its functions, never at its top level, where it may not be there yet.
`@ampatspell/tiny-resend` doesn't import the backend, so its `deliverWithResend()` can be called there.

```ts
// src/tiny/server.ts
import '$app/server';
import { sendEmail, type OnSignedUp } from '@ampatspell/tiny/server';

export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  await sendEmail({ name: 'welcome', props: { name: user.email, url }, to: user.email });
};
```

## Errors module

`src/tiny/errors.ts` is what the app reports the errors it catches with. The backend loads it on the server and in the
browser both, so it may not hold secrets, and calls the hook it exports:

| Export    | Type      | When                                |
| --------- | --------- | ----------------------------------- |
| `onError` | `OnError` | An error has been caught and logged |

`OnError` is exported from `@ampatspell/tiny/server` and `@ampatspell/tiny/client` both, and is:

```ts
type OnError = (caught: {
  message: string; // what failed, as logged after `[tiny]`: `GET /posts failed`
  error: unknown; // what was thrown
  context?: Record<string, string>; // what it failed for, such as `{ request }` or `{ fileId }`
}) => void | Promise<void>;
```

An `onError` that's `undefined`, such as `reportToSentry()`'s without a `dsn`, is as if there were none: errors are only
logged. One that's neither stops `getTiny()`, so the app doesn't start. Typing it as `OnError` has the type check
catch it first.

It is given the errors tiny catches and carries on from, once they're logged, to report them, such as to Sentry:

- on the server, a request's unknown error, or a remote function's invalid arguments (`handleError` from `getTiny()`),
  an `onSignedUp` that threw, a test email that couldn't be sent, and the files and users services' own, such as a
  thumbnail that couldn't be made, and what a [job](jobs.md) throws, the app's or tiny's;
- in the browser, a page's unknown error (`handleError` from `@ampatspell/tiny/client`), and the events' own, such as a
  listener that threw.

Nothing waits for it, and if it throws or rejects, that is only logged.

`reportToSentry({ dsn })`, from its own package,
[`@ampatspell/tiny-sentry`](https://github.com/ampatspell/tiny/blob/main/sentry/README.md), is an `onError` that reports
to Sentry, or rustrak, with Sentry's Node SDK on the server and its browser SDK in the browser; `undefined` without a
`dsn`. It doesn't import the backend, so it can be called at `errors.ts`'s top level.

```ts
// src/tiny/errors.ts
import { SENTRY_DSN } from '$app/env/public';
import { reportToSentry } from '@ampatspell/tiny-sentry';

export const onError = reportToSentry({ dsn: SENTRY_DSN });
```

The app's own code reports the errors it catches the same way, with `captureError`, from `@ampatspell/tiny/server` on
the server and `@ampatspell/tiny/client` in the browser:

```ts
import { captureError } from '@ampatspell/tiny/server';

try {
  await fetchBackground();
} catch (error) {
  captureError({ message: "Couldn't load the background", error, context: { url } });
}
```

An app without `src/hooks.client.ts` gets one from the plugin. An app with its own exports the backend's
`handleError`, or calls it from its own:

```ts
// src/hooks.client.ts
export { handleError } from '@ampatspell/tiny/client';
```

The client `handleError` logs unknown errors with the page that failed to load, and gives them to `onError`. It doesn't
log `error()`s or 404s, and leaves the page SvelteKit's defaults.
