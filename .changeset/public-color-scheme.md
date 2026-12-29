---
'@ampatspell/tiny': minor
---

`useColorScheme()`, from `@ampatspell/tiny/color-scheme.svelte`, tells any page of an app which color scheme is `picked`, light, dark or as the system is, and which one shows, its `current`. On the server, which doesn't know the system's, that's the `fallback` in `src/tiny/theme.ts`, `light` unless it's set. `pick()` picks one, as the dashboard's switch does.
