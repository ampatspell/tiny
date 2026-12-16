import { uploads } from 'virtual:tiny/roles';
import { run } from '../utils/utils';
import { roles } from './roles';
// `Tiny.Role`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/**
 * The roles that may upload files: `admin`, and the `uploads` the app's `src/tiny/roles.ts` names, or without them,
 * every role but `visitor`, a new user's.
 */
export const uploadRoles = run((): readonly Tiny.Role[] => {
  if (uploads) {
    // Typed by the app's `defineRoles()`, which only takes its roles
    return ['admin', ...(uploads as readonly Tiny.Role[])];
  }
  return roles.filter((role) => role !== 'visitor');
});
