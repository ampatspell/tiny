---
'@ampatspell/tiny-cli': minor
---

The editors from `tiny generate single`, `list`, `daily` and `message` have a blank `knownErrors`, and call their commands in `this.withKnownErrors()`: fill it in to show an error beside the field it's about.
