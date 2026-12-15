import { Resend } from 'resend';

/** What `deliverWithResend()` sends with: both optional, as environment variables that may not be set. */
export type ResendOptions = {
  /** Resend's API key. */
  apiKey: string | undefined;
  /** Who emails are from, such as `App <hello@example.com>`. */
  from: string | undefined;
};

/** An email to send: what `deliverEmail` in the app's `src/tiny/server.ts` is given. */
export type ResendEmail = {
  /** The address, or addresses, it's to. */
  to: string | string[];
  /** Its subject line. */
  subject: string;
  /** Its HTML body. */
  html: string;
  /** Its plain text body. */
  text: string;
};

/**
 * A `deliverEmail` that sends with [Resend](https://resend.com), from `from` with `apiKey`; `undefined` without
 * either, so that `sendEmail()` logs each email in dev, and rejects in production. Export it from the app's
 * `src/tiny/server.ts`:
 *
 *   import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
 *   import { deliverWithResend } from '@ampatspell/tiny-resend';
 *
 *   export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
 */
export const deliverWithResend = ({ apiKey, from }: ResendOptions) => {
  if (!apiKey || !from) {
    return undefined;
  }
  const client = new Resend(apiKey);
  return async ({ to, subject, html, text }: ResendEmail) => {
    const { error } = await client.emails.send({ from, to, subject, html, text });
    if (error) {
      throw new Error(`[tiny] Resend didn't send "${subject}": ${error.message}`);
    }
  };
};
