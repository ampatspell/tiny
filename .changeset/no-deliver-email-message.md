---
'@ampatspell/tiny': minor
---

`sendEmail()`: without a `deliverEmail`, what it logs in dev, and its error in production, say that it may be exported but `undefined`, as `deliverWithResend()` is without `RESEND_API_KEY` or `EMAIL_FROM`, instead of only that `src/tiny/server.ts` has none.
