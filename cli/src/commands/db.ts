import { log, outro } from '@clack/prompts';
import { databaseFile } from '@ampatspell/tiny-server';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { databaseDirectory, isBuild, withApp } from '../app.js';
import { run } from '../utils.js';

/**
 * Opens the app's database in litecli, if it's installed, else run through `uvx` (no install needed), or in `sqlite3`
 * where there is no `uvx`. In a production build, the database in `.tiny` in the working directory.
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
      log.warn(`\`${command}\` not found`);
      continue;
    }
    if (code !== 0) {
      throw new Error(`${command} exited with ${code}`);
    }
    outro('Closed');
    return;
  }
  throw new Error('Install litecli, or uv to run it: https://docs.astral.sh/uv/');
};

/**
 * Runs a command that owns the terminal until it exits. Resolves with its exit code, or
 * `undefined` if the command isn't installed.
 */
const interactive = async (command: string, args: string[]) => {
  // Ctrl-C is for the command, not for us.
  const ignore = () => {};
  process.on('SIGINT', ignore);
  try {
    return await new Promise<number | null | undefined>((resolve, reject) => {
      spawn(command, args, { stdio: 'inherit' })
        .on('error', (error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? resolve(undefined) : reject(error)))
        .on('exit', resolve);
    });
  } finally {
    process.off('SIGINT', ignore);
  }
};
