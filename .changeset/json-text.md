---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

Queries give text that's JSON as text, as the generated types say. It was parsed if it looked like an object or a list, so a title of `[1]` came back as a list. A column with JSON in it, or a query with Kysely's `jsonArrayFrom()`, now needs a `JSON.parse()`, or Kysely's `ParseJSONResultsPlugin` on that query.
