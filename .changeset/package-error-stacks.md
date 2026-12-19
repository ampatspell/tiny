---
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny': minor
---

Errors thrown only in packages, such as in one of the backend's remote functions, are logged and given to `onError` with their stack, in dev and in production: SvelteKit trimmed it to the app's own code, which left only the message.
