---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`deliverWithResend({ apiKey, from })` from `@ampatspell/tiny/server/resend` delivers emails with Resend, logging them in
dev without a key: `src/tiny/server.ts` exports it as `deliverEmail`. The backend depends on `resend`, so
`tiny generate bootstrap` no longer installs it in the app.
