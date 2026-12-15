# @ampatspell/tiny-resend

Sends an app's emails with [Resend](https://resend.com): a `deliverEmail` for the app's `src/tiny/server.ts`. A
package of its own, so that an app sending emails some other way doesn't install Resend. `tiny generate bootstrap`
installs it, and its `server.ts` exports it.

## deliverWithResend()

`deliverWithResend({ apiKey, from })` is a `deliverEmail` that sends each email `sendEmail()` renders, from `from`
(such as `App <hello@example.com>`) with `apiKey`. It rejects if Resend doesn't send it.

Without an `apiKey` or a `from` it is `undefined`, as if `server.ts` exported no `deliverEmail`: `sendEmail()` logs
each email in dev, and rejects in production. Bootstrap's `server.ts` gives it `RESEND_API_KEY` and `EMAIL_FROM`,
optional environment variables its `src/env.ts` declares:

```ts
// src/tiny/server.ts
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { deliverWithResend } from '@ampatspell/tiny-resend';

export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
```

It doesn't import `@ampatspell/tiny`, so unlike `@ampatspell/tiny/server` it can be called at `server.ts`'s top level.
