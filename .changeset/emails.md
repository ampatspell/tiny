---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

Emails from Svelte components: `renderEmail(component, props)` from `@ampatspell/tiny/server` renders one to its subject
(its `<title>`), its HTML with the CSS inlined and its custom properties resolved, and its plain text. An email's
component, and each one it renders, has `<svelte:options css="injected" />`. `tiny scaffolds bootstrap` adds
`vitePreprocess()` to the Vite config, which compiles their SCSS, and copies the playground's
`src/tiny/emails/layout.svelte`, which declares the emails' colors and fonts.
