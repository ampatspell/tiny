import { transforms } from '@sveltejs/sv-utils';
import { hasAppFile } from '../../../files.js';
import { DATA_DIR, GITIGNORE_FILE } from '../../../paths.js';
import type { Workspace } from '../workspace.js';

/** The lines that already ignore it: `.tiny`, `/.tiny`, `.tiny/` or `/.tiny/`. */
const IGNORED = /^\/?\.tiny\/?\s*$/m;

/** Adds `.tiny`, the app's data, to its `.gitignore`, if it has one and doesn't ignore it yet. */
export const ignoreData = (workspace: Workspace) => {
  if (!hasAppFile(workspace.root, GITIGNORE_FILE)) {
    return;
  }
  workspace.file(
    GITIGNORE_FILE,
    transforms.text(({ content, text }) => {
      return IGNORED.test(content) ? false : text.add(content, DATA_DIR);
    }),
    { note: `: ignores ${DATA_DIR}`, kept: `: ignores ${DATA_DIR}` },
  );
};
