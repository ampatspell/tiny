import { log } from '@clack/prompts';
import { db } from './db.js';
import { generate } from './generate/index.js';
import { migrate } from './migrate.js';
import { purge } from './purge.js';
import { scaffolds } from './scaffolds/index.js';
import { types } from './types.js';

/** How a command was started. */
export type CommandContext = {
  /** Whether it was picked from the menu (plain `tiny`), not named on the command line. */
  fromMenu: boolean;
};

/** A command: `tiny <command> <args…>`. */
export type Command = {
  /** Shown next to the command in the menu and in `--help`. */
  hint: string;
  /** The arguments it takes, for `--help` (e.g. `[description]`). */
  args?: string;
  /** More about the command, for `tiny <command> --help`. */
  description?: string;
  /** Whether it runs in a production build (`build` and `.tiny`, no source), where the others aren't offered. */
  build?: boolean;
  /** Runs the command with the arguments after its name (`tiny <command> <args…>`). */
  run(args: string[], context: CommandContext): Promise<void>;
};

/** Commands under one name: `tiny <group> <command> <args…>`. */
export type Group = {
  /** Shown next to the group in the menu and in `--help`. */
  hint: string;
  /** More about the group, for `tiny <group> --help`. */
  description?: string;
  /** Its commands, in menu order: those it has without loading anything. */
  commands: Record<string, Command>;
  /** Loads the rest of its commands, such as `generate`'s from GitHub, listed after `commands`. */
  load?: () => Promise<Record<string, Command>>;
};

/** Whether `entry` is a group of commands. */
export const isGroup = (entry: Command | Group) => {
  return 'commands' in entry;
};

/**
 * All of `group`'s commands, in menu order: its own, then those it loads (less any named as one of its own). If
 * loading fails, it warns and has only its own.
 */
export const groupCommands = async (group: Group) => {
  if (!group.load) {
    return group.commands;
  }
  try {
    const loaded = Object.entries(await group.load()).filter(([name]) => {
      return !Object.hasOwn(group.commands, name);
    });
    return { ...group.commands, ...Object.fromEntries(loaded) };
  } catch (error) {
    log.warn(error instanceof Error ? error.message : String(error));
    return group.commands;
  }
};

/** Those of `commands` a production build runs (`isBuild`): the commands marked `build`. */
export const buildCommands = (commands: Record<string, Command | Group>) => {
  return Object.fromEntries(Object.entries(commands).filter(([, entry]) => !isGroup(entry) && entry.build));
};

/** The `tiny` commands, in menu order. */
export const commands: Record<string, Command | Group> = {
  generate,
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
      "Its `DB` extends the server's and types `locals.database.db` (registered in src/tiny/tiny.d.ts, `tiny scaffolds bootstrap`).\n" +
      'Rerun after adding migrations.',
    run: types,
  },
  db: {
    hint: 'open the database in litecli (or through uvx) or sqlite3',
    description:
      'Opens .tiny/database.sqlite in litecli if it is installed, else through uvx, or in sqlite3 without uv.\n' +
      'Also runs in a production build (build and .tiny, no src), such as the Docker image.',
    build: true,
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
    hint: "add tiny's defaults (bootstrap) or a section (message, galleries, …) from GitHub",
    args: '[name]',
    description:
      'Adds a section to the app: lists those it can scaffold (bootstrap, message, galleries, …) to pick one from, or\n' +
      "takes its name. Copies its files from the playground in tiny's repository on GitHub (asks before overwriting\n" +
      'one), its migrations timestamped now, and registers it in src/tiny/resources.ts as the playground does. Then\n' +
      "migrates and writes the app's tables' types (as `tiny types`). Warns of thumbnails it uses that the app lacks.\n" +
      'Without a terminal and a name, only lists them.',
    run: scaffolds,
  },
};
