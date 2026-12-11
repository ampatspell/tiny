---
'@ampatspell/tiny': minor
---

`useCurrentUser()`, from `@ampatspell/tiny/auth/utils.svelte`, gives a component inside the guard the signed-in user
(`current`), and `signIn` and `signOut` that keep its busy context busy (`isBusy`). `hello.svelte` sets it, with
`setCurrentUser()`, and the guard reads the user from it: `Guard`'s options no longer take `current`. `guard.svelte` no
longer takes a `validate` prop: it reads the app's `src/tiny/validate.ts` itself, or the backend's default.
