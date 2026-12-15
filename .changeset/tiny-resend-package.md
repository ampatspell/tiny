---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-resend': minor
---

Move Resend into its own package, `@ampatspell/tiny-resend`: `deliverWithResend()` is imported from it, not from `@ampatspell/tiny/server/resend`, and is `undefined` without an `apiKey` or a `from`, leaving `sendEmail()` to log in dev. `tiny generate bootstrap` installs it.
