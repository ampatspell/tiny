// What the app's server code shares, such as an API client with its key: `server` from `@ampatspell/tiny/server`,
// typed with these exports. Only server code may import it (remote functions, hooks.server.ts, +server.ts): the
// browser can't load it, so it may hold secrets.
//
//   import { server } from '@ampatspell/tiny/server';
//
// The backend calls the hooks it exports, by name: `deliverEmail` and `onSignedUp`, below.
//
// The backend loads this file, and it imports the backend: use what it imports from `@ampatspell/tiny/server` inside
// its functions, never at its top level.

// Throws if imported on the client
import '$app/server';
import { dev } from '$app/env';
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { sendEmail, type DeliverEmail, type OnSignedUp } from '@ampatspell/tiny/server';
import { Resend } from 'resend';

/**
 * Delivers the emails `sendEmail()` from `@ampatspell/tiny/server` sends, with Resend: from `EMAIL_FROM`, such as
 * `App <hello@example.com>`, with `RESEND_API_KEY`, both declared in `src/env.ts`. Without them, in dev, logs each
 * instead.
 */
export const deliverEmail: DeliverEmail = async ({ to, subject, html, text }) => {
  if (!RESEND_API_KEY || !EMAIL_FROM) {
    if (dev) {
      console.log(`[email] To ${[to].flat().join(', ')}, not sent: set RESEND_API_KEY and EMAIL_FROM\n`);
      console.log(`${subject}\n\n${text}\n`);
      return;
    }
    throw new Error('Set RESEND_API_KEY and EMAIL_FROM to send emails');
  }
  const { error } = await new Resend(RESEND_API_KEY).emails.send({ from: EMAIL_FROM, to, subject, html, text });
  if (error) {
    throw new Error(`Resend didn't send "${subject}": ${error.message}`);
  }
};

/** Sends the welcome email to whoever signs up: rendered, and in dev logged, until Resend is set up. */
export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  const { email } = user;
  await sendEmail({
    name: 'welcome',
    props: { name: email, url },
    to: email,
  });
};
