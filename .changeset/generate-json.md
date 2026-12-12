---
'@ampatspell/tiny-cli': minor
---

`tiny generate`'s resources (`single`, `list` and `daily`) are listed in the playground's `generate.json`, loaded from
GitHub when they're asked for, so a new one reaches the CLI without a release. `migration` stays the CLI's own, first,
and runs without loading it; offline, it's the only one offered. A group's `load` adds commands after its own
