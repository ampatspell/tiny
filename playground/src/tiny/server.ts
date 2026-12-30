// What the app's server code shares, such as an API client with its key: `getServer()` from
// `@ampatspell/tiny/server`, typed with these exports. Only server code may import it (remote functions,
// hooks.server.ts, +server.ts): the browser can't load it, so it may hold secrets.
//
//   import { getServer } from '@ampatspell/tiny/server';
//
// The backend calls the hooks it exports, by name: `deliverEmail` and `onSignedUp`, below.
//
// The backend loads this file, and it imports the backend: use what it imports from `@ampatspell/tiny/server` inside
// its functions, never at its top level. `@ampatspell/tiny-resend` doesn't import the backend: its `deliverWithResend()`
// is called at the top level.

// Throws if imported on the client
import '$app/server';
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { sendEmail, type OnSignedUp } from '@ampatspell/tiny/server';
import { deliverWithResend } from '@ampatspell/tiny-resend';

/**
 * Delivers the emails `sendEmail()` from `@ampatspell/tiny/server` sends, with Resend: from `EMAIL_FROM`, such as
 * `App <hello@example.com>`, with `RESEND_API_KEY`, both declared in `src/env.ts`. In dev they're logged instead, but
 * for those to `devEmails`, exported from here: `export const devEmails: DevEmails = ['me@mycompany.com']`.
 */
export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });

/** Sends the welcome email to whoever signs up: rendered, and in dev logged, until Resend is set up. */
export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  await sendEmail({ name: 'welcome', props: { name: user.email, url }, to: user.email });
};
