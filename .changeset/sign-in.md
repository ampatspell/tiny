---
'@ampatspell/tiny-server': minor
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Signing in and up is harder to abuse:

- Trying too many passwords makes the next try wait, by address, by email and by both, and so does signing up often from one address. The forms say for how long; `signIn` and `signUp` reject with a 429, `ErrorCode.tooManyAttempts`.
- Signing out ends the session, copies of its token included, and leaves the user's others signed in. A new password ends all of them, but for a session given as `keepSession`.
- `defineRoles([…], { signUp: false })` closes sign-up: only admins add users then, but for the app's first one, who still signs up and becomes an admin.
- What signs up has to look like an email.

Everyone has to sign in once more after the update, which adds a `user_sessions` table. In an app with the users resource, whoever changes their own password there is signed out too, unless its `saveUser` calls `getUsers().updateUser(id, changes, { keepSession: (await getVerifiedToken())?.sessionId })`, as `tiny generate` now does.

Behind a proxy, set adapter-node's `ADDRESS_HEADER`, such as to `x-forwarded-for`, as the `Dockerfile` from `tiny generate docker` now does: without it, everyone's tries count as one client's.

`createAuth()` of `@ampatspell/tiny-server` takes the database service first: `createAuth(database, users, options)`.
