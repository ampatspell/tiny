import { cancel, isCancel, outro, text } from '@clack/prompts';
import { addMigration } from '@tiny/server';
import path from 'node:path';
import { withApp } from '../app.js';

/** Where the app's migrations live (`@tiny/vite` bundles them), in the app. */
const MIGRATIONS_DIR = 'src/tiny/migrations';

/**
 * Adds an app migration, `src/tiny/migrations/<timestamp>_<description>.ts`: the description
 * from `tiny migration <description>`, or asked for.
 */
export async function migration(args: string[]) {
  let description = args.join(' ');
  if (!description && process.stdin.isTTY) {
    const answer = await text({ message: 'Description', placeholder: 'create posts' });
    if (isCancel(answer)) {
      cancel('Cancelled');
      process.exit(0);
    }
    description = answer;
  }
  if (!description.trim()) {
    throw new Error('A description is required: tiny migration <description>');
  }
  const file = await withApp(async (vite) => addMigration(path.join(vite.config.root, MIGRATIONS_DIR), description));
  outro(`Created ${path.relative(process.cwd(), file)}`);
}
