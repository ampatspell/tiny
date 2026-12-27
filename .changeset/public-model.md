---
'@ampatspell/tiny': minor
---

`utils/options.svelte` has two classes for an app's own models. A `Model` says what it is as a string, such as `<Counter:1 {count=0}>` in a log: its `meta` has its name and which of its fields it shows. An `OptionsModel` is one made with options, each a value or a `getter()`, which its fields read from `this.opts`.
