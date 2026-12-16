# Sign-in and sign-up

Gaps found by reading the code on 2026-12-16, none of them tried, and a plan for them. None is fixed yet.

Nobody but the maintainer uses tiny yet, so this isn't urgent, and may be public.

## What's wrong

1. **Passwords can be guessed without limit.** Nothing slows down `signIn` (`backend/src/lib/auth/auth.remote.ts`).
2. **A password can be one character.** `checkPassword` in `server/src/users/index.ts` only rejects an empty one.
3. **Sessions outlive a password change.** A token lasts 30 days, and `verifyToken` (`server/src/auth/index.ts`) only
   checks its signature and that the user exists.
4. **Signing out doesn't end a session.** It deletes the cookie: a copy of the token goes on working.
5. **Anyone can sign up, always.** They become a `visitor`, with no setting to prevent it, and the email only has to be
   non-empty.
6. **The first to sign up becomes an admin**, so on a new deploy it may be a stranger.
7. **Welcome emails go to any address.** With `onSignedUp` from `tiny generate resend`, whoever signs up with someone
   else's address has the app email them.

Already fine: an unknown email takes as long as a wrong password, roles are read from the database and not the token, and
uploads are served sandboxed.

## Plan

A change each, in this order. They aren't started, and the questions are for the maintainer.

### 1. Limit attempts

- Count failed sign-ins in memory, in the server's auth service: the app is one Node process, as events rely on already.
  Reset on success, and forget old counts.
- Count by address and email together, and more loosely by address alone and by email alone. Slow an email down rather than
  lock it, or a stranger could keep an admin out.
- Answer with a 429 and an `ErrorCode` of its own, which the form shows.
- Limit sign-ups by address too, which also limits the welcome emails.
- Behind a proxy, `getClientAddress()` is the proxy's address unless adapter-node's `ADDRESS_HEADER` is set: document it,
  and set it in what `tiny generate docker` adds. Without it, everyone shares one count.
- Require 8 characters in a new password, in `addUser` and `updateUser`, not in `signIn`: passwords there are keep
  working.

### 2. End sessions

- A `session_version` number on `users`, by a migration of the server's, and in the token. `verifyToken` reads the user
  already, so comparing it costs nothing more. A token without one counts as the first version, so nobody is signed out by
  the update.
- Raise it when the password changes. Whoever changes their own gets a new cookie, and stays signed in.
- Events: a connection made before the change stays open, so close the user's.
- **To decide:** should signing out end the session everywhere, by raising the version, or only here, with a table of
  sessions? Suggested: keep it as it is, and add "Sign out everywhere".

### 3. Close sign-up

- A setting in the app, such as `signUp: false`. `signUp` then rejects, and the sign-in form doesn't offer it.
- The first admin still has to get in. `tiny user` isn't in a production build, so today signing up is the only way there.
- **To decide:** how the first admin is made in production. Suggested: while there are no users, signing up takes a code
  that the app logs as it starts, so only who can read its log becomes the admin. Or offer `tiny user` in production
  builds.
- **To decide:** whether new apps start with sign-up closed. Suggested: yes, as most only need the people who edit them.
- Check that the email looks like one.

### Checking it

There are no tests, so try each in a generated app: too many wrong passwords, a second browser after a password change,
a copied cookie after signing out, signing up while closed, and the first admin of an empty database.
