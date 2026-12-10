import { ROLES_FILE } from '../../paths.js';
import { fileStep } from './step.js';

/** The app's roles, an example: `@tiny/vite` loads its default export. */
export const roles = fileStep({
  file: ROLES_FILE,
  mode: 'create',
  content: [
    "import { defineRoles } from '@tiny/backend/roles';",
    '',
    "// Users' roles besides the default ones (`visitor`, a new user's, and `admin`)",
    'export default defineRoles([]);',
    '',
  ].join('\n'),
});
