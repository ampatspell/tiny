---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

Emails from Svelte components: `src/tiny/emails/<name>/subject.svelte` and `body.svelte`. `renderEmail` from
`@ampatspell/tiny/server` renders one to a plain-text subject, an HTML body with its CSS inlined, and a plain-text
body; `emails` has the app's emails. The Vite plugin compiles the components' styles to be inlined, and serves them as
`virtual:tiny/emails`.
