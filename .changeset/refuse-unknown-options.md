---
'@ampatspell/tiny-cli': minor
---

Every `tiny` command refuses options and arguments it doesn't take, and shows its usage, rather than ignore them: `tiny purge --dry-run --yes` deleted the app's data.
