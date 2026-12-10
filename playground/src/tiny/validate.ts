import { defineValidate } from '@tiny/backend/validate';

// Who may see which pages: each path's roles and its parent's; the deepest path a page is under decides. The backend's,
// under `/_admin`, are for admins, but its messages are for editors too; the app's own are for anyone
export default defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin'] }, () => {
    path('messages', { roles: ['editor'] });
  });
});
