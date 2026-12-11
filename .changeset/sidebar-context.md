---
'@ampatspell/tiny': minor
---

`@ampatspell/tiny/sidebar/model.svelte` is now `@ampatspell/tiny/sidebar/context.svelte`, and its sidebars' context is
made with Svelte's `createContext`. `useSidebars()` throws outside the backend instead of returning `undefined`.
