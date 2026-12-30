# Access

Who may see which pages of an app, and who may sign in and up.

## Who may see which pages

`validate.ts` is a tree of paths and the roles that may see them, each path relative to the one it's in. Without it,
`/_admin` is for admins, and the app's own pages are for anyone:

```ts
// src/tiny/validate.ts
import { defineValidate } from '@ampatspell/tiny/validate';

export default defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin'] }, () => {
    path('message', { roles: ['editor'] });
  });
});
```

The deepest path a page is under decides. Pages under none are for anyone, as are those of a path with
`roles: 'anyone'`.

A path inside another adds to its roles: `message` is for admins and editors. It can't take any away, so to keep a page
from some who may see the rest, give it a `path()` of its own, beside the other. Here editors see all of the admin but
its users:

```ts
export default defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin', 'editor'] });
  path('/_admin/users', { roles: ['admin'] });
});
```

It guards pages, not the remote functions they call: those need an [assert](server.md#in-remote-functions) of their own.

## Signing in and up

The admin, and each page `validate.ts` keeps for some, shows a sign-in form to whoever isn't signed in. It also offers to
sign up, as a `visitor`. `signUp: false` in `roles.ts` closes that, for an app whose admins add its users:

```ts
// src/tiny/roles.ts
export default defineRoles(() => ({ roles: ['editor'], signUp: false }));
```

The app's first user signs up either way, and becomes an admin: do that as soon as it's deployed, before someone else
does.

Signing out ends that session, and a new password ends all of the user's. To keep whoever changes their own signed in,
give `updateUser` their session:

```ts
const verified = await getVerifiedToken();
await getUsers().updateUser(id, { password }, { keepSession: verified?.sessionId });
```

Too many attempts to sign in or up have to
[wait](https://github.com/ampatspell/tiny/blob/main/server/README.md#users-and-auth), by the client's address among
others. Behind a proxy, that's the proxy's, the same for everyone, unless adapter-node's `ADDRESS_HEADER` names the
header the client's is in, such as `x-forwarded-for`, which the `Dockerfile` from `tiny generate docker` does. Set it
only behind a proxy that sets the header itself: otherwise anyone could make theirs up.

No one checks that an email is its user's. An `onSignedUp` that sends an email sends it to whatever address was given.

## Users in the admin

To manage the app's users in the admin, add the users resource to `src/tiny/resources.ts`:

```ts
import { users } from '@ampatspell/tiny/resources/defined/users/users';

export default defineResources(() => ({
  // …
  users: users(),
}));
```

It's a list of the users, each with its email, full name and role, any of the app's, and a field for a new password.
Admins, and only they, add, change and delete them there. Who signs up shows in the list at once.

It takes the resource's options (`label`, `icon`, `isHidden`) too. To extend it, with columns of the app's own in the
`users` table or more on its screen, run `npx tiny generate users` instead: it copies the whole resource into the app,
to be changed there.
