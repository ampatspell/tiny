import type { DefaultRole } from '@ampatspell/tiny-server';

/**
 * The roles every app has: `visitor`, a new user's, and `admin`. As `@ampatspell/tiny-server`'s `defaultRoles`, which isn't
 * imported: this is for the client too.
 */
export const defaultRoles: readonly DefaultRole[] = ['visitor', 'admin'];

/**
 * The roles the app adds to the default ones (`visitor`, a new user's, and `admin`). The default export of
 * `src/tiny/roles.ts`:
 *
 *   export default defineRoles(['editor']);
 *
 * `tiny generate bootstrap` sets it up: copies the CLI's template, and registers its roles, so `Tiny.Role` has them.
 * Without it, users have the default ones.
 */
export const defineRoles = <const R extends string>(roles: readonly R[]) => {
  const all = [...defaultRoles, ...roles];
  return {
    /** All roles a user can have: the default ones, then the app's. */
    roles: all.filter((role, index) => all.indexOf(role) === index),
  };
};

/** The app's roles, as `defineRoles()` returns them. */
export type RolesDefinition<R extends string = string> = ReturnType<typeof defineRoles<R>>;
