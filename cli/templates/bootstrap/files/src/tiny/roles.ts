import { defineRoles } from '@ampatspell/tiny/roles';

// Users' roles besides the default ones (`visitor`, a new user's, and `admin`). Every role but `visitor` may upload files:
// to choose which may, besides `admin`, name them, `defineRoles(['editor'], { uploads: ['editor'] })`
export default defineRoles(['editor']);
