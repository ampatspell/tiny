import { roles as appRoles } from 'virtual:tiny/config';
import { defaultRoles } from '../roles';
// `Tiny.Role`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/**
 * All roles a user can have, on the client and the server: the default ones (`visitor`, `admin`), then those the app
 * adds in `src/tiny/config.ts` (`defineRoles()`). For a role dropdown, or to check a role:
 *
 *   const items = roles.map((value) => ({ value, label: sentenceCase(value) }));
 */
export const roles = (appRoles ?? defaultRoles) as readonly Tiny.Role[];
