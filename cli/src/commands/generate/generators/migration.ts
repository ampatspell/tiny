import { log } from '@clack/prompts';
import { addMigration } from '@ampatspell/tiny-server';
import path from 'node:path';
import { MIGRATIONS_DIR } from '../../../paths.js';
import type { Generator } from '../generator.js';

/**
 * `tiny generate migration <description>`: adds an app migration, `src/tiny/migrations/<timestamp>_<description>.ts`,
 * the description as given or asked for. Its `up` throws until written: it isn't run, nor are the types written.
 */
export const migration: Generator = {
  hint: 'a migration',
  description: [
    'Adds src/tiny/migrations/<timestamp>_<description>.ts. Asks for the description if not given.',
    'Its `up` throws until written, so an empty migration is never recorded as run.',
  ].join('\n'),
  name: { label: 'description', placeholder: 'create posts' },
  run: ({ workspace: { root }, name = '' }) => {
    const file = addMigration(path.join(root, MIGRATIONS_DIR), name);
    log.step(`Created ${path.relative(root, file)}`);
  },
};
