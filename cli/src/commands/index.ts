import { db } from './db.js';
import { migrate } from './migrate.js';
import { migration } from './migration.js';
import { types } from './types.js';

export interface Command {
  /** Shown next to the command in the menu. */
  hint: string;
  /** Runs the command with the arguments after its name (`tiny <command> <args…>`). */
  run(args: string[]): Promise<void>;
}

/** The `tiny` commands, in menu order. */
export const commands: Record<string, Command> = {
  migration: { hint: 'add a migration', run: migration },
  migrate: { hint: 'run pending migrations', run: migrate },
  types: { hint: "generate Kysely types for the app's tables", run: types },
  db: { hint: 'open the database in litecli (uvx) or sqlite3', run: db },
};
