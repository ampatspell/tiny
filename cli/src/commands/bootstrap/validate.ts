import { fileStep } from './step.js';

/** Who may see which pages, the backend's default: `@tiny/vite` loads its default export. */
export const validate = fileStep({
  file: 'src/tiny/validate.ts',
  mode: 'create',
  content: [
    "import { defineValidate, validatePrefix } from '@tiny/backend/validate';",
    '',
    "// Who may see which pages, asked in turn: the first that doesn't allow a page decides. The backend's, under",
    "// `/_admin`, are for admins; the app's own are for anyone",
    'export default defineValidate([',
    "  validatePrefix({ prefix: '/_admin', roles: ['admin'] }),",
    '  // Pages under `except` are left to the validators after it: instead of the one above, the',
    "  // backend's messages for editors too",
    "  // validatePrefix({ prefix: '/_admin', roles: ['admin'], except: ['/_admin/messages'] }),",
    "  // validatePrefix({ prefix: '/_admin/messages', roles: ['admin', 'editor'] }),",
    ']);',
    '',
  ].join('\n'),
});
