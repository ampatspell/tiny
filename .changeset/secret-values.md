---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

`secret(value, label)`, from `@ampatspell/tiny/server`, gives a query a value that's logged as its label: `<token>` for `secret(token, 'token')`. Users' password hashes are logged as `<password>`.
