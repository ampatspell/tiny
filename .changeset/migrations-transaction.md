---
'@ampatspell/tiny-server': minor
---

Pending migrations run in one transaction: if one fails, none of them is applied, where its first changes used to stay and break the next start. Foreign keys aren't enforced while they run, so a table can be rebuilt without deleting the rows that reference it, and migrations that leave rows referencing missing ones fail. Processes that migrate at the same time take turns, where one used to fail. A migration can no longer open a transaction of its own.
