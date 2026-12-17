---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
---

A user's new role counts right away, with the token they have: it no longer has to be renewed. An editor made an admin while at `/_admin` gets the page, where it could stay at "Your role has changed" until the page was loaded again. Tokens no longer carry the role, and those made before stay valid.

Removed, as nothing needs them now:

- `@ampatspell/tiny`: `ErrorCode.roleChanged`, which `assertRole` rejected with, `@ampatspell/tiny/auth` (`isRoleChanged`, `isRoleChangedBody`), `@ampatspell/tiny/auth/renewal` (`renewToken`), the `renew` command, and `isRoleChanged` of `getCurrentUser()` and `useCurrentUser()`.
- `@ampatspell/tiny-server`: `auth.renew`, and the `role` of what `auth.verifyToken` resolves to.
