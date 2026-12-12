import { confirm, log, outro } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import { databaseDirectory, withApp } from '../app.js';
import { exitCancelled, orExit } from '../prompts.js';

/**
 * Deletes the app's data, its `.tiny` directory (the database included), once confirmed: asked for, or
 * with `--yes`. The app's migrations rerun from the start when it starts again.
 */
export const purge = async (args: string[]) => {
  const directory = await withApp(async (vite) => databaseDirectory(vite.config.root));
  const relative = path.relative(process.cwd(), directory) || '.';
  if (!fs.existsSync(directory)) {
    outro(`No ${relative} to delete`);
    return;
  }

  const yes = args.includes('--yes') || args.includes('-y');
  if (!yes) {
    if (!process.stdin.isTTY) {
      throw new Error(`Not deleting ${relative} without a confirmation: tiny purge --yes`);
    }
    const answer = orExit(
      await confirm({
        message: `Delete ${relative} and all of the app's data in it?`,
        initialValue: false,
      }),
    );
    if (!answer) {
      exitCancelled();
    }
  }

  log.warn('A running app keeps the deleted database open: restart it');
  fs.rmSync(directory, { recursive: true, force: true });
  outro(`Deleted ${relative}`);
};
