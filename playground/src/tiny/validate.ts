import { defineValidate, validatePrefix } from '@tiny/backend/validate';

// Who may see which pages, asked in turn: the first that doesn't allow a page decides. The backend's, under `/_admin`,
// are for admins, but its messages are for editors too; the app's own are for anyone
export default defineValidate([
  validatePrefix({ prefix: '/_admin', roles: ['admin'], except: ['/_admin/messages'] }),
  validatePrefix({ prefix: '/_admin/messages', roles: ['admin', 'editor'] }),
]);
