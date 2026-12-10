import { outro } from '@clack/prompts';
import { withApp } from '../../app.js';
import { database } from './database.js';
import { gitignore } from './gitignore.js';
import { imports } from './imports.js';
import { readme } from './readme.js';
import { register } from './register.js';
import type { BootstrapStep } from './step.js';
import { thumbnails } from './thumbnails.js';

/** What `tiny bootstrap` does, in order. */
const STEPS: BootstrapStep[] = [imports, gitignore, database, thumbnails, register, readme];

/**
 * Adds tiny's defaults to the app: the `#tiny/*` import, files it doesn't have yet and generated ones (rewritten).
 * Safe to rerun.
 */
export async function bootstrap() {
  const root = await withApp(async (vite) => vite.config.root);
  for (const step of STEPS) {
    step.run(root);
  }
  outro('Bootstrapped');
}
