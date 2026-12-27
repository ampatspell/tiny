import type { DefaultRole } from '@ampatspell/tiny-server';

/**
 * The roles every app has: `visitor`, a new user's, and `admin`. As `@ampatspell/tiny-server`'s `defaultRoles`, which isn't
 * imported: this is for the client too.
 *
 * @internal
 */
export const defaultRoles: readonly DefaultRole[] = ['visitor', 'admin'];

/** What the app's `src/tiny/roles.ts` sets: its roles, and what they may do. */
export type RolesOptions<R extends string = string> = {
  /** The roles besides the default ones (`visitor`, a new user's, and `admin`). @default none */
  roles?: readonly R[];
  /**
   * Who may upload files, besides admins, who always may: users with one of these roles. No one who isn't signed in
   * may. @default every role but `visitor`
   */
  uploads?: readonly (NoInfer<R> | DefaultRole)[];
  /**
   * Whether anyone may sign up, as a `visitor`. With `false`, only admins add users, but for the app's first one, who
   * signs up and becomes an admin. @default true
   */
  signUp?: boolean;
};

/** The app's roles, as `defineRoles()` returns them. */
export type RolesDefinition<R extends string = string> = {
  /** All roles a user can have: the default ones, then the app's. */
  roles: (R | DefaultRole)[];
  /** The roles that may upload files, besides `admin`; `undefined` for each but `visitor`. */
  uploads: readonly (R | DefaultRole)[] | undefined;
  /** Whether anyone may sign up; `undefined` for yes. */
  signUp: boolean | undefined;
};

/**
 * The roles the app adds to the default ones (`visitor`, a new user's, and `admin`). The default export of
 * `src/tiny/roles.ts`:
 *
 *   export default defineRoles(() => ({ roles: ['editor'] }));
 *
 * `tiny generate bootstrap` sets it up: copies the CLI's template, and registers its roles, so `Tiny.Role` has them.
 * Without it, users have the default ones.
 *
 * `uploads` names the roles that may upload files, besides `admin`, where it isn't each but `visitor`:
 *
 *   export default defineRoles(() => ({ roles: ['editor', 'member'], uploads: ['editor'] }));
 *
 * `signUp: false` closes sign-up, for an app whose users are added by its admins:
 *
 *   export default defineRoles(() => ({ roles: ['editor'], signUp: false }));
 */
export const defineRoles = <const R extends string = never>(cb: () => RolesOptions<R>): RolesDefinition<R> => {
  const { roles = [], uploads, signUp } = cb();
  const all = [...defaultRoles, ...roles];
  return {
    roles: all.filter((role, index) => all.indexOf(role) === index),
    uploads,
    signUp,
  };
};
