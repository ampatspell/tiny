---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

`startJob()` runs work that outlives a request, such as sending an email to each subscriber, and gives it the services: shutting down aborts its signal and waits for it before closing the database, and what it throws once stopped isn't reported. tiny's README says how to use it, and that `sendEmail()` to several addresses shows them to each other. The guide for coding agents says how to add a generated table's columns, and how to read a query right after refreshing it.
