import { defineRoles } from '@ampatspell/tiny-backend/roles';

// Users' roles besides the default ones (`visitor`, a new user's, and `admin`)
export default defineRoles(['editor']);
