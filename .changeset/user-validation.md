---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny-vite': minor
---

What a user's email and new password can be is the same wherever they're set: the forms, `signUp`, `tiny user`, and `addUser` and `updateUser`. Users there already stay as they are.

- A new password can't start or end with whitespace. Changing a user's password, calling `signUp` directly, and `addUser` and `updateUser` took one.
- An email has to look like one, 254 characters at most: `addUser` and `updateUser` took any text. The forms and `signUp` now take addresses they turned down, such as `o'neil@example.com` or `jānis@example.com`, which `tiny user` could add but the sign-in form refused.

The checks are `validateEmail` and `validatePassword`, from `@ampatspell/tiny-server/users/validation`, with `maxEmailLength` and `passwordLength`: `@ampatspell/tiny-server/password-length` is gone. `EmailSchema`, from `@ampatspell/tiny/utils/schema`, is the email's for a remote function, as `PasswordSchema` is the password's: an app's `users.remote.ts`, from `tiny generate users`, can use it for `email` in `createUser` and `saveUser`.
