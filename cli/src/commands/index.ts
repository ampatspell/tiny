import { db } from './db.js';
import { deleteData } from './delete-data.js';
import { migrate } from './migrate.js';
import { migration } from './migration.js';
import { types } from './types.js';

export interface Command {
  /** Shown next to the command in the menu and in `--help`. */
  hint: string;
  /** The arguments it takes, for `--help` (e.g. `[description]`). */
  args?: string;
  /** More about the command, for `tiny <command> --help`. */
  description?: string;
  /** Runs the command with the arguments after its name (`tiny <command> <args…>`). */
  run(args: string[]): Promise<void>;
}

/** The `tiny` commands, in menu order. */
export const commands: Record<string, Command> = {
  migration: {
    hint: 'add a migration',
    args: '[description]',
    description:
      'Adds src/tiny/migrations/<timestamp>_<description>.ts. Asks for the description if not given.\n' +
      'Its `up` throws until written, so an empty migration is never recorded as run.',
    run: migration,
  },
  migrate: {
    hint: 'run pending migrations',
    description: "Runs the server's and the app's pending migrations on .local/database.sqlite.",
    run: migrate,
  },
  types: {
    hint: "generate Kysely types for the app's tables",
    description:
      "Migrates the database, then writes the app's tables' types to src/tiny/database.ts.\n" +
      "Its `DB` extends the server's and types `locals.database.db`. Rerun after adding migrations.",
    run: types,
  },
  db: {
    hint: 'open the database in litecli (uvx) or sqlite3',
    description: 'Opens .local/database.sqlite in litecli through uvx, or in sqlite3 without uv.',
    run: db,
  },
  'delete-data': {
    hint: "delete the app's data (.local)",
    args: '[--yes]',
    description:
      'Deletes .local, the database included, once confirmed (or with --yes).\n' +
      'The migrations rerun from the start when the app starts again.',
    run: deleteData,
  },
};
