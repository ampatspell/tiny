---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

What makes something new, and can be called anywhere, is `create…`; `use…` is for what's called as a component is made. From `@ampatspell/tiny`:

- `useAction()` is `createAction()`.
- `useEvents()` is gone: `emitEvent()` sends an event to this browser's tabs, and `onEvent()` listens to one outside a component, where `useEvent()` can't be called.
