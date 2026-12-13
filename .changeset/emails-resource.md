---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An emails resource: `emails({ list })` from `@ampatspell/tiny/resources/defined/emails/emails`, added to the app's
`defineResources`, lists the app's emails in the admin, each rendered with its `sample`. In dev, an edit to an email or
to `src/tiny/emails.ts` refreshes the browser's queries: tiny's Vite plugin sends `tiny:emails`, as the emails are only
loaded on the server.
