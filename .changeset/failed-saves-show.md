---
'@ampatspell/tiny': minor
---

A save, an add or a delete that fails says why, in the page's header, or in "Add new", above the fields. The error was only in the console, and "Add new" stayed open without a word. It shows an `error()`'s new optional `reason`, else its `message`, such as "Email is already used", and "Something went wrong" for any other, which goes to `onError` too if it was thrown in the browser. An editor's `save` and `create` can show one beside the field it's about instead: its `knownErrors` says which, for what they call in `this.withKnownErrors()`. `this.withErrors()` does so for one call. An editor's `withBusy.create`, `save` and `destroy` no longer reject: if your app calls them, `create` resolves to `undefined` and `destroy` to `false` when they fail, and `editor.fields.rejection` says why.
