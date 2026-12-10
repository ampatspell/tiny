import { bootstrap } from './bootstrap/index.js';
import { db } from './db.js';
import { migrate } from './migrate.js';
import { migration } from './migration.js';
import { purge } from './purge.js';
import { scaffolds } from './scaffolds/index.js';
import { types } from './types.js';

/** How a command was started. */
export interface CommandContext {
  /** Whether it was picked from the menu (plain `tiny`), not named on the command line. */
  fromMenu: boolean;
}

export interface Command {
  /** Shown next to the command in the menu and in `--help`. */
  hint: string;
  /** The arguments it takes, for `--help` (e.g. `[description]`). */
  args?: string;
  /** More about the command, for `tiny <command> --help`. */
  description?: string;
  /** Runs the command with the arguments after its name (`tiny <command> <args…>`). */
  run(args: string[], context: CommandContext): Promise<void>;
}

/** The `tiny` commands, in menu order. */
export const commands: Record<string, Command> = {
  bootstrap: {
    hint: "add tiny's defaults to the app",
    description:
      "Adds tiny's defaults the app doesn't have yet, and rewrites the generated ones; then runs the pending\n" +
      "migrations and writes the app's tables' types (as `tiny migrate` and `tiny types`). Safe to rerun.\n" +
      '- vite.config: `tiny()`, remote functions and `await` in components if not set, and adapter-node if no\n' +
      '  adapter is (or adapter-auto)\n' +
      '- package.json: the `#tiny/*` import of src/tiny\n' +
      "- .gitignore: the app's data (.tiny), if the app has a .gitignore\n" +
      "- src/tiny/database.ts: the app's tables' types (only the server's until `tiny types`)\n" +
      '- src/tiny/thumbnails.ts: the thumbnails made of each image uploaded (an example)\n' +
      "- src/tiny/tiny.d.ts: registers them with the backend (`database.db`'s tables, `Tiny.Thumbnail`'s names)\n" +
      "- README.md: about tiny, its files and commands, and the DevTools (Shift+Option+D); only replaces `sv create`'s",
    run: bootstrap,
  },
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
    description:
      "Runs the server's and the app's pending migrations on .tiny/database.sqlite.\n" +
      "Picked from the menu (plain `tiny`), then also writes the app's tables' types, as `tiny types`.",
    run: migrate,
  },
  types: {
    hint: "generate Kysely types for the app's tables",
    description:
      "Migrates the database, then writes the app's tables' types to src/tiny/database.ts.\n" +
      "Its `DB` extends the server's and types `locals.database.db` (registered in src/tiny/tiny.d.ts, `tiny bootstrap`).\n" +
      'Rerun after adding migrations.',
    run: types,
  },
  db: {
    hint: 'open the database in litecli (uvx) or sqlite3',
    description: 'Opens .tiny/database.sqlite in litecli through uvx, or in sqlite3 without uv.',
    run: db,
  },
  purge: {
    hint: "delete the app's data (.tiny)",
    args: '[--yes]',
    description:
      'Deletes .tiny, the database included, once confirmed (or with --yes).\n' +
      'The migrations rerun from the start when the app starts again.',
    run: purge,
  },
  scaffolds: {
    hint: 'add a section (messages, galleries, users, …) from GitHub',
    args: '[name]',
    description:
      'Adds a section to the app: lists those it can scaffold (messages, galleries, users, …) to pick one from, or\n' +
      "takes its name. Copies its files from the playground in tiny's repository on GitHub (asks before overwriting\n" +
      'one), its migrations timestamped now, and registers it in src/tiny/resources.ts as the playground does. Then\n' +
      "migrates and writes the app's tables' types (as `tiny types`). Warns of thumbnails it uses that the app lacks.\n" +
      'Without a terminal and a name, only lists them. The repository is private:\n' +
      "it uses GITHUB_TOKEN, GH_TOKEN or the GitHub CLI's token (`gh auth login`).",
    run: scaffolds,
  },
};
