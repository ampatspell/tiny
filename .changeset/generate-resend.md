---
'@ampatspell/tiny-cli': minor
---

`tiny generate resend` sets an app up to send its emails with Resend: installs `@ampatspell/tiny-resend`, adds `RESEND_API_KEY` and `EMAIL_FROM` to `src/env.ts`, and to `src/tiny/server.ts` `deliverEmail` and `onSignedUp`, which sends the welcome email. `tiny generate bootstrap` no longer adds any of these: an app sends no email to whoever signs up until it's run.
