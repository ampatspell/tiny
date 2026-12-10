import { log, outro } from '@clack/prompts';
import path from 'node:path';
import { withApp } from '../../app.js';
import { writeAppTypes } from '../types.js';
import { database } from './database.js';
import { gitignore } from './gitignore.js';
import { imports } from './imports.js';
import { readme } from './readme.js';
import { register } from './register.js';
import { roles } from './roles.js';
import type { BootstrapStep } from './step.js';
import { thumbnails } from './thumbnails.js';
import { validate } from './validate.js';
import { vite } from './vite.js';

/** What `tiny bootstrap` does, in order. */
const STEPS: BootstrapStep[] = [imports, gitignore, database, thumbnails, roles, validate, register, readme];

/**
 * Adds tiny's defaults to the app: `tiny()` and what it needs in the Vite config, the `#tiny/*` import, files it doesn't have yet and generated ones (rewritten).
 * Then, with those in place, runs the pending migrations and writes the app's tables' types (`tiny types`, which
 * migrates first). Safe to rerun.
 */
export async function bootstrap() {
  // Before the app is loaded: loading it fails without `tiny()` and the options it needs
  vite.run(process.cwd());
  const root = await withApp(async (server) => server.config.root);
  for (const step of STEPS) {
    step.run(root);
  }
  // Loaded again: the app's config and `src/tiny` as they are now
  const types = await withApp(writeAppTypes);
  log.step(`Migrated, and generated ${path.relative(root, types)}`);
  outro('Bootstrapped');
}
