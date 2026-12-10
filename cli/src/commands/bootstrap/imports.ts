import { log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import type { BootstrapStep } from './step.js';

/** The subpath import added to the app's `package.json`, for what it defines in `src/tiny`. */
const IMPORT = { key: '#tiny/*', value: './src/tiny/*' };

/** Adds `#tiny/*` to the app's `package.json` `imports`, unless it has one (kept, the app's to edit). */
export const imports: BootstrapStep = {
  run: (root) => {
    const file = path.join(root, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(file, 'utf8')) as { imports?: Record<string, string> };
    if (pkg.imports?.[IMPORT.key] !== undefined) {
      log.step(`Kept ${IMPORT.key} in package.json`);
      return;
    }
    pkg.imports = { ...pkg.imports, [IMPORT.key]: IMPORT.value };
    fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
    log.step(`Added ${IMPORT.key} to package.json`);
  },
};
