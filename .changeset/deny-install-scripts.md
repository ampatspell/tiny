---
'@ampatspell/tiny-cli': minor
---

`tiny scaffolds bootstrap` denies the install scripts of better-sqlite3, @parcel/watcher and fsevents in the app's
`allowScripts`, so npm doesn't warn of them: each ships its native binary prebuilt.
