import { log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import type { BootstrapStep } from './step.js';

/** The app's data directory (`createTiny()`'s database and files), kept out of git. */
const ENTRY = '.tiny';

/** The lines that already ignore it: `.tiny`, `/.tiny`, `.tiny/` or `/.tiny/`. */
const IGNORED = /^\/?\.tiny\/?\s*$/m;

/** Adds `.tiny` to the app's `.gitignore`, if it has one and doesn't ignore it yet. */
export const gitignore: BootstrapStep = {
  run: (root) => {
    const file = path.join(root, '.gitignore');
    if (!fs.existsSync(file)) {
      return;
    }
    const content = fs.readFileSync(file, 'utf8');
    if (IGNORED.test(content)) {
      log.step(`Kept ${ENTRY} in .gitignore`);
      return;
    }
    const separator = content && !content.endsWith('\n') ? '\n' : '';
    fs.writeFileSync(file, `${content}${separator}${ENTRY}\n`);
    log.step(`Added ${ENTRY} to .gitignore`);
  },
};
