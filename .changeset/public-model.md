---
'@ampatspell/tiny': minor
---

The new `utils/models` has two classes for an app's own models. A `Model` says what it is as a string, such as `<Counter:1 {count=0}>` in a log: its `meta`, made with `this.defineMeta({ name, serialized })`, has its name and which of its public fields it shows, both optional. An `OptionsModel` is one made with options, each a value or a `getter()`, which its fields read from `this.opts`.

`utils/options.svelte` is now `utils/options`, and its `options()` is public: it makes the options a function was given, each a value or a `getter()`, into a read-only object that reads the value each has now.
