---
'@ampatspell/tiny': minor
---

Signing in or up that fails says why under the form's title, and an email that's already used beside its field. Being offline, or an error the server didn't expect, only reached the console: it shows "Something went wrong".

`signIn()` and `signUp()`, from `@ampatspell/tiny/auth/utils.svelte`, and `useCurrentUser().signIn()` reject with the server's error, where they resolved to `false` for a wrong email or password, or a used email. If your app calls them, catch `ErrorCode.invalidCredentials` and `ErrorCode.emailTaken` instead.
