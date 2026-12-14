// Throws if imported on the client
import '$app/server';
import { dev } from '$app/env';
import { Resend } from 'resend';
// Types only: this module imports nothing of the app's `src/tiny/server.ts`, so that file may call
// `deliverWithResend()` at its top level
import type { DeliverEmail } from './_server';

/** What `deliverWithResend()` sends with: both optional, as environment variables that may not be set. */
export type ResendOptions = {
  /** Resend's API key. */
  apiKey: string | undefined;
  /** Who emails are from, such as `App <hello@example.com>`. */
  from: string | undefined;
};

/**
 * A `deliverEmail` that sends with [Resend](https://resend.com), from `from` with `apiKey`. Without either, in dev, it
 * logs each email instead, and in production rejects. Export it from the app's `src/tiny/server.ts`:
 *
 *   import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
 *   import { deliverWithResend } from '@ampatspell/tiny/server/resend';
 *
 *   export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
 */
export const deliverWithResend = ({ apiKey, from }: ResendOptions) => {
  const client = apiKey ? new Resend(apiKey) : undefined;
  const deliver: DeliverEmail = async ({ to, subject, html, text }) => {
    if (!client || !from) {
      if (dev) {
        console.log(`[tiny] To ${[to].flat().join(', ')}, not sent: Resend has no apiKey or from\n`);
        console.log(`${subject}\n\n${text}\n`);
        return;
      }
      throw new Error(`[tiny] Can't send "${subject}": Resend has no apiKey or from`);
    }
    const { error } = await client.emails.send({ from, to, subject, html, text });
    if (error) {
      throw new Error(`[tiny] Resend didn't send "${subject}": ${error.message}`);
    }
  };
  return deliver;
};
