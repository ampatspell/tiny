import { log } from '@clack/prompts';
import { readAppFile, writeAppFile } from '../../files.js';
import { DATA_DIR, GITIGNORE_FILE } from '../../paths.js';
import type { BootstrapStep } from './step.js';

/** The lines that already ignore it: `.tiny`, `/.tiny`, `.tiny/` or `/.tiny/`. */
const IGNORED = /^\/?\.tiny\/?\s*$/m;

/** Adds `.tiny` to the app's `.gitignore`, if it has one and doesn't ignore it yet. */
export const gitignore: BootstrapStep = {
  run: (root) => {
    const content = readAppFile(root, GITIGNORE_FILE);
    if (content === undefined) {
      return;
    }
    if (IGNORED.test(content)) {
      log.step(`Kept ${DATA_DIR} in ${GITIGNORE_FILE}`);
      return;
    }
    const separator = content && !content.endsWith('\n') ? '\n' : '';
    writeAppFile(root, GITIGNORE_FILE, `${content}${separator}${DATA_DIR}\n`, { log: false });
    log.step(`Added ${DATA_DIR} to ${GITIGNORE_FILE}`);
  },
};
