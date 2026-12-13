---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An emails resource: `emails()` from `@ampatspell/tiny/resources/defined/emails/emails`, added to the app's
`defineResources` (`emails: emails()`), lists the app's emails in the admin, each rendered with its `sample`. It takes a
resource's options. In dev, an edit to an email or
to `src/tiny/emails.ts` refreshes the browser's queries: tiny's Vite plugin sends `tiny:emails`, as the emails are only
loaded on the server.
