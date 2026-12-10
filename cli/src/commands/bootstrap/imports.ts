import { log } from '@clack/prompts';
import { readPackage, writePackage } from '../../files.js';
import { PACKAGE_FILE, TINY_DIR } from '../../paths.js';
import type { BootstrapStep } from './step.js';

/** The subpath import added to the app's `package.json`, for what it defines in `src/tiny`. */
const IMPORT = { key: '#tiny/*', value: `./${TINY_DIR}/*` };

/** Adds `#tiny/*` to the app's `package.json` `imports`, unless it has one (kept, the app's to edit). */
export const imports: BootstrapStep = {
  run: (root) => {
    const pkg = readPackage(root);
    if (pkg.imports?.[IMPORT.key] !== undefined) {
      log.step(`Kept ${IMPORT.key} in ${PACKAGE_FILE}`);
      return;
    }
    pkg.imports = { ...pkg.imports, [IMPORT.key]: IMPORT.value };
    writePackage(root, pkg);
    log.step(`Added ${IMPORT.key} to ${PACKAGE_FILE}`);
  },
};
