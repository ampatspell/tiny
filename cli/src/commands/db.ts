import { log, outro } from '@clack/prompts';
import { databaseFile } from '@ampatspell/tiny-server';
import fs from 'node:fs';
import path from 'node:path';
import { databaseDirectory, isBuild, withApp } from '../app.js';
import { interactive, notInstalled } from '../interactive.js';
import { run } from '../utils.js';

/**
 * Opens the app's database in litecli, if it's installed, else run through `uvx` (no install needed), or in `sqlite3`
 * where there is no `uvx`, saying how to get litecli. In a production build, the database in `.tiny` in the working directory.
 */
export const db = async () => {
  const root = process.cwd();
  const build = isBuild(root);
  const directory = await run(async () => {
    if (build) {
      return databaseDirectory(root);
    }
    return withApp(async (vite) => databaseDirectory(vite.config.root));
  });
  const file = databaseFile(directory);
  if (!fs.existsSync(file)) {
    const fix = build ? 'start the app' : 'run `tiny migrate` or start the app';
    throw new Error(`No database at ${file} yet: ${fix}`);
  }

  // Relative, so the shells' prompts show `.tiny/database.sqlite`, not the whole path
  const relative = path.relative(process.cwd(), file);
  const shells: [command: string, args: string[]][] = [
    ['litecli', [relative]],
    ['uvx', ['litecli', relative]],
    ['sqlite3', [relative]],
  ];
  for (const [command, args] of shells) {
    const code = await interactive(command, args);
    if (code === undefined) {
      if (command === 'litecli') {
        log.warn(notInstalled('litecli', 'https://litecli.com'));
      }
      continue;
    }
    if (code !== 0) {
      throw new Error(`${command} exited with ${code}`);
    }
    outro('Closed');
    return;
  }
  throw new Error('No uvx to run litecli with either, nor sqlite3: install one of them');
};
