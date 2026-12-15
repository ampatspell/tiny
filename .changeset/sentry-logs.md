---
'@ampatspell/tiny-sentry': minor
---

`reportToSentry()` logs where the server reports errors to as it starts, or that it doesn't, without a `dsn` or with one that isn't valid, then each error reported. One that couldn't be, as the server it's sent to rejects it or doesn't respond, is logged too, in the browser as well.
