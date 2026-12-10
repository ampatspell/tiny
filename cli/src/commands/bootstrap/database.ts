import { fileStep } from './step.js';

/** The app's tables' types, until `tiny types` writes them: only the server's. */
export const database = fileStep({
  file: 'src/tiny/database.ts',
  mode: 'create',
  content: [
    "// The app's tables' types: `tiny types` writes them here from its migrations. Until then, only the server's.",
    "export type { DB } from '@tiny/backend/database';",
    '',
  ].join('\n'),
});
