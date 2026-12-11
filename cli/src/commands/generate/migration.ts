import { outro, text } from '@clack/prompts';
import { addMigration } from '@ampatspell/tiny-server';
import path from 'node:path';
import { withApp } from '../../app.js';
import { MIGRATIONS_DIR } from '../../paths.js';
import { orExit } from '../../prompts.js';

/**
 * Adds an app migration, `src/tiny/migrations/<timestamp>_<description>.ts`: the description
 * from `tiny generate migration <description>`, or asked for.
 */
export const migration = async (args: string[]) => {
  let description = args.join(' ');
  if (!description && process.stdin.isTTY) {
    description = orExit(await text({ message: 'Description', placeholder: 'create posts' }));
  }
  if (!description.trim()) {
    throw new Error('A description is required: tiny generate migration <description>');
  }
  const file = await withApp(async (vite) => addMigration(path.join(vite.config.root, MIGRATIONS_DIR), description));
  outro(`Created ${path.relative(process.cwd(), file)}`);
};
