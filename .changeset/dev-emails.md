---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

Breaking: in dev, `sendEmail()` only sends to the addresses, or domains, that `src/tiny/server.ts` exports as `devEmails`: `export const devEmails: DevEmails = ['me@mycompany.com', '@test.mycompany.com']`. The rest are logged, and all of them without it, so that a copy of production's data can't send emails to real people. Production sends to everyone, as before.

`sendEmail()` resolves to `{ delivered }`, the addresses it was delivered to: none if it was only logged. The emails resource's test button says so too.
