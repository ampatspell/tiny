import type { Command, Group } from '../index.js';
import { migration } from './migration.js';
import { single } from './single.js';

/** What `tiny generate` adds to the app, in menu order. */
const commands: Record<string, Command> = {
  migration: {
    hint: 'add a migration',
    args: '[description]',
    description:
      'Adds src/tiny/migrations/<timestamp>_<description>.ts. Asks for the description if not given.\n' +
      'Its `up` throws until written, so an empty migration is never recorded as run.',
    run: migration,
  },
  single: {
    hint: 'add a single resource: one row, edited in the admin',
    args: '[name]',
    description:
      "Adds a single resource named <name> (a-z, 0-9; asked for if not given), made from the playground's `single`:\n" +
      'its migration, timestamped now, src/tiny/resources/<name>/ (its query and command, editor and page), and its\n' +
      "entry in src/tiny/resources.ts. Then migrates and writes the app's tables' types (as `tiny types`).",
    run: single,
  },
};

/** `tiny generate <command>`: adds a migration or a resource to the app. */
export const generate: Group = {
  hint: 'add a migration or a resource',
  description: 'Adds a migration or a resource to the app. Without a command, pick one from a menu.',
  commands,
};
