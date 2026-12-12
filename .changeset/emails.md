---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

Emails from Svelte components: an app's are in `src/tiny/emails/<name>/subject.svelte` and `body.svelte`. Tiny's
features send some under names they know (`TinyEmails`), and are off without them: `forgot-password` for a password
reset. `renderEmail` from `@ampatspell/tiny/server` renders one to a plain-text subject, an HTML body with its CSS
inlined, and a plain-text body; `emails` has the app's, and `hasEmail` tells whether it has one of tiny's. The admin's
Emails previews each. The Vite plugin compiles the emails' styles to be inlined, and serves them as `virtual:tiny/emails`.
