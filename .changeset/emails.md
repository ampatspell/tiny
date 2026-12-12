---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-vite': minor
---

Emails from Svelte components: `renderEmail(component, props)` from `@ampatspell/tiny/server` renders one to its subject
(its `<title>`), its HTML with the CSS inlined and its custom properties resolved, and its plain text; `emails` has the
app's, by name, from `defineEmails()` in `src/tiny/emails.ts`: each its component and `sample`, demo props checked
against its own, typed once registered (`Tiny.Emails`). Tiny's Vite plugin compiles the components in `src/tiny/emails`
with `css="injected"`, for their styles to be inlined. `tiny scaffolds bootstrap` adds `vitePreprocess()` to the Vite
config, which compiles their SCSS, and copies the playground's `src/tiny/emails.ts`, its welcome email and their layout,
which declares the emails' colors and fonts.
