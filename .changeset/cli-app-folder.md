---
'@ampatspell/tiny-cli': minor
---

`tiny` runs only in a tiny app's folder, one whose `package.json` depends on `@ampatspell/tiny`: anywhere else it stops
before doing anything, so it no longer writes a migration or a resource into a folder that isn't an app's.
