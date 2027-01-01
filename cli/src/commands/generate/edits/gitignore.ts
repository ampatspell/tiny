import { transforms } from '@sveltejs/sv-utils';
import { hasAppFile } from '../../../files.js';
import { DATA_DIR, DOTENV_FILE, GITIGNORE_FILE } from '../../../paths.js';
import type { Workspace } from '../workspace.js';

/** What's kept out of git, and the lines that already ignore it. */
const IGNORED = [
  // `.tiny`, `/.tiny`, `.tiny/` or `/.tiny/`
  { entry: DATA_DIR, lines: /^\/?\.tiny\/?\s*$/m },
  // `.env`, `/.env`, `.env*` or `*.env`
  { entry: DOTENV_FILE, lines: /^\/?(?:\.env\*?|\*\.env)\s*$/m },
];

/** Adds the app's data, `.tiny`, and its `.env` to its `.gitignore`, if it has one, those it doesn't ignore yet. */
export const ignoreData = (workspace: Workspace) => {
  if (!hasAppFile(workspace.root, GITIGNORE_FILE)) {
    return;
  }
  const note = `: ignores ${IGNORED.map(({ entry }) => entry).join(' and ')}`;
  workspace.file(
    GITIGNORE_FILE,
    transforms.text(({ content, text }) => {
      let edited = content;
      for (const { entry, lines } of IGNORED) {
        if (!lines.test(edited)) {
          edited = text.add(edited, entry);
        }
      }
      return edited;
    }),
    { note, kept: note },
  );
};
