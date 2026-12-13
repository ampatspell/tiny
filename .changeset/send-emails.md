---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders one of the app's emails, its props typed, and
delivers it with `deliverEmail`, exported from the app's `src/tiny/server.ts` and typed `DeliverEmail`. Without one,
it logs the email in dev, and rejects in production. `tiny generate bootstrap` installs `resend`, and its `server.ts`
delivers with Resend, from `EMAIL_FROM` with `RESEND_API_KEY`, which its `src/env.ts` declares, logging each email in
dev until those are set; its `onSignedUp` sends the welcome email.
