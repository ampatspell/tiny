import { defineRoles } from '@ampatspell/tiny/roles';

// Users' roles besides the default ones (`visitor`, a new user's, and `admin`)
export default defineRoles(() => ({ roles: ['editor', 'foobar'] }));
