import { VALIDATE_FILE } from '../../paths.js';
import { fileStep } from './step.js';

/** Who may see which pages, the backend's default: `@tiny/vite` loads its default export. */
export const validate = fileStep({
  file: VALIDATE_FILE,
  mode: 'create',
  content: [
    "import { defineValidate } from '@tiny/backend/validate';",
    '',
    "// Who may see which pages: each path's roles and its parent's; the deepest path a page is under decides. The",
    "// backend's, under `/_admin`, are for admins; the app's own are for anyone",
    'export default defineValidate(({ path }) => {',
    "  path('/_admin', { roles: ['admin'] }, () => {",
    '    // Its messages for editors too',
    "    // path('messages', { roles: ['editor'] });",
    '  });',
    '});',
    '',
  ].join('\n'),
});
