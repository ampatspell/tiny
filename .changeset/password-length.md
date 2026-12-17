---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

A new password has to be 4 to 250 characters wherever it's set: until now only the forms and `tiny user` checked, so calling `signUp` directly, or `addUser` and `updateUser`, took any that wasn't empty. `signUp` rejects others with a 400. The limits are `passwordLength`, from `@ampatspell/tiny-server/password-length`. The sign-in form takes any password, with the new `currentPassword` validator, so those set before go on working.

In an app with the users resource, use `PasswordSchema` from `@ampatspell/tiny/utils/schema` for `password` in `createUser` and `saveUser` (`v.optional(PasswordSchema)`), as `tiny generate` now does: without it, a password that's too short is a 500 and not a 400.
