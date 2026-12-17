---
'@ampatspell/tiny': minor
---

A user whose role changes while they're at a page they had no access to, such as an editor made an admin at `/_admin`, gets the page once their token is renewed. It could stay at "Your role has changed" until the page was loaded again.
