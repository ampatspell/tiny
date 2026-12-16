import { outro } from '@clack/prompts';
import path from 'node:path';
import { openAppDatabase, withApp } from '../app.js';
import type { Args } from '../args.js';
import { formatApp } from '../format.js';
import type { CommandContext } from './index.js';
import { writeAppTypes } from './types.js';

/**
 * Runs the app's pending migrations, as the app does when it starts. Picked from the menu, then also writes the app's
 * tables' types (`tiny types`).
 */
export const migrate = async (_args: Args, { fromMenu }: CommandContext) => {
  if (fromMenu) {
    // Migrates first
    const out = await withApp(writeAppTypes);
    await formatApp(process.cwd());
    outro(`Migrated, and generated ${path.relative(process.cwd(), out)}`);
    return;
  }
  await withApp(async (vite) => {
    const database = await openAppDatabase(vite);
    await database.close();
  });
  outro('Migrated');
};
