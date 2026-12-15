// Throws if imported on the client
import '$app/server';
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { deliverWithResend } from '@ampatspell/tiny-resend';

/**
 * Delivers the emails `sendEmail()` from `@ampatspell/tiny/server` sends, with Resend: from `EMAIL_FROM`, such as
 * `App <hello@example.com>`, with `RESEND_API_KEY`, both declared in `src/env.ts`. Without them, in dev, logs each
 * instead.
 */
export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
