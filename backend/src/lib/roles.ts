import type { DefaultRole } from '@ampatspell/tiny-server';

/**
 * The roles every app has: `visitor`, a new user's, and `admin`. As `@ampatspell/tiny-server`'s `defaultRoles`, which isn't
 * imported: this is for the client too.
 */
export const defaultRoles: readonly DefaultRole[] = ['visitor', 'admin'];

/** What the app's `src/tiny/roles.ts` sets about its roles. */
export type RolesOptions<R extends string = string> = {
  /**
   * Who may upload files, besides admins, who always may: users with one of these roles. No one who isn't signed in
   * may. @default every role but `visitor`
   */
  uploads?: readonly (NoInfer<R> | DefaultRole)[];
};

/**
 * The roles the app adds to the default ones (`visitor`, a new user's, and `admin`). The default export of
 * `src/tiny/roles.ts`:
 *
 *   export default defineRoles(['editor']);
 *
 * `tiny generate bootstrap` sets it up: copies the CLI's template, and registers its roles, so `Tiny.Role` has them.
 * Without it, users have the default ones.
 *
 * `uploads` names the roles that may upload files, besides `admin`, where it isn't each but `visitor`:
 *
 *   export default defineRoles(['editor', 'member'], { uploads: ['editor'] });
 */
export const defineRoles = <const R extends string>(roles: readonly R[], { uploads }: RolesOptions<R> = {}) => {
  const all = [...defaultRoles, ...roles];
  return {
    /** All roles a user can have: the default ones, then the app's. */
    roles: all.filter((role, index) => all.indexOf(role) === index),
    /** The roles that may upload files, besides `admin`; `undefined` for each but `visitor`. */
    uploads,
  };
};

/** The app's roles, as `defineRoles()` returns them. */
export type RolesDefinition<R extends string = string> = ReturnType<typeof defineRoles<R>>;
