import { defineRoles } from '@ampatspell/tiny/roles';

// Only the default roles, and nobody signs up. The first user still does, and becomes an admin
export default defineRoles(() => ({ signUp: false }));
