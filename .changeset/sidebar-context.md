---
'@ampatspell/tiny': minor
---

`@ampatspell/tiny/sidebar/model.svelte` is now `@ampatspell/tiny/sidebar/context.svelte`, its sidebars' context is
made with Svelte's `createContext`, and `useSidebars()` throws outside the backend instead of returning `undefined`.
`compact`, the narrow-screen media query, is in `@ampatspell/tiny/media-queries`.
