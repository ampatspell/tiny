import type { Args, Takes } from '../args.js';
import { backup } from './backup.js';
import { check } from './check.js';
import { db } from './db.js';
import { generate } from './generate/index.js';
import { migrate } from './migrate.js';
import { purge } from './purge.js';
import { restore } from './restore.js';
import { rollback } from './rollback.js';
import { s3 } from './s3.js';
import { types } from './types.js';
import { user } from './user.js';

/** How a command was started. */
export type CommandContext = {
  /** Whether it was picked from the menu (plain `tiny`), not named on the command line. */
  fromMenu: boolean;
};

/** A command: `tiny <command> <args…>`. */
export type Command = Takes & {
  /** Shown next to the command in the menu and in `--help`. */
  hint: string;
  /** Its options and arguments, for `--help` (e.g. `[description]`): those in `options` and `positionals`. */
  args?: string;
  /** More about the command, for `tiny <command> --help`. */
  description?: string;
  /** Whether it runs in a production build (`build` and `.tiny`, no source), where the others aren't offered. */
  build?: boolean;
  /** Runs the command with its options and arguments, once it's known to take them. */
  run(args: Args, context: CommandContext): Promise<void>;
};

/** Commands under one name: `tiny <group> <command> <args…>`. */
export type Group = {
  /** Shown next to the group in the menu and in `--help`. */
  hint: string;
  /** More about the group, for `tiny <group> --help`. */
  description?: string;
  /** Its commands, in menu order. */
  commands: Record<string, Command>;
};

/** Whether `entry` is a group of commands. */
export const isGroup = (entry: Command | Group) => {
  return 'commands' in entry;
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
  rollback: {
    hint: "undo the app's latest migration",
    args: '[--yes]',
    options: ['yes'],
    description:
      "Undoes the app's latest migration on .tiny/database.sqlite with its `down`, once confirmed (or with --yes),\n" +
      'having backed it up.\n' +
      'For development: the migration is pending again, so edit or delete it before the app next starts.',
    run: rollback,
  },
  types: {
    hint: "generate Kysely types for the app's tables",
    description:
      "Migrates the database, then writes the app's tables' types to src/tiny/database.ts.\n" +
      "Its `DB` extends the server's and types `locals.database.db` (registered in src/tiny/tiny.d.ts, `tiny generate bootstrap`).\n" +
      'Then formats the app with its `format` script, if it has one. Rerun after adding migrations.',
    run: types,
  },
  user: {
    hint: 'add a user with a role, an admin by default, or change one',
    args: '[email] [--role <role>] [--password <password>]',
    options: ['role', 'password'],
    positionals: 1,
    description:
      "Adds a user to .tiny/database.sqlite, with one of the app's roles: admin, unless --role names another. Without\n" +
      '--password, makes one up and says it. Sends no email.\n' +
      'If the email is a user already, changes their role, their password, or both, to those given.\n' +
      "The app's first user is always an admin, so whoever signs up after this is a visitor.\n" +
      'For development: it is not offered in a production build, such as the Docker image.',
    run: user,
  },
  check: {
    hint: 'format the app, then check its types, lint it and build it',
    description:
      "Runs the app's own scripts, those its package.json has: format, check, lint and build, all of them even if one\n" +
      'fails. What format and build say is shown only if they do.\n' +
      'Fails if any did, and if tiny warned, in the build, of remote functions anyone can call, or of pages whose queries\n' +
      'reject some who may see them.\n' +
      'It replaces build. With CI set in the environment, it formats nothing: lint says what is not formatted.',
    run: check,
  },
  db: {
    hint: 'open the database in litecli (or through uvx) or sqlite3',
    description:
      'Opens .tiny/database.sqlite in litecli if it is installed, else through uvx, or in sqlite3 without uv.\n' +
      'Also runs in a production build (build and .tiny, no src), such as the Docker image.',
    build: true,
    run: db,
  },
  s3: {
    hint: "open the app's folder in the bucket in rclone",
    args: '[--all]',
    options: ['all'],
    description:
      "Opens the app's folder in the bucket its S3_… variables name, where tiny backup puts its backups, in rclone's\n" +
      'browser (rclone ncdu): ? shows its keys, and d deletes, once confirmed, which can break backups.\n' +
      "--all: the whole bucket, other instances' folders too, if the key can list it.\n" +
      "If rclone isn't installed, says how to get it: https://rclone.org/install/\n" +
      'For development: it is not offered in a production build, such as the Docker image.',
    run: s3,
  },
  backup: {
    hint: "back the app's data up to S3",
    args: '[--yes]',
    options: ['yes'],
    description:
      "Uploads a copy of .tiny/database.sqlite, and the files that aren't there yet, to the app's folder in the bucket\n" +
      'that S3_ENDPOINT, S3_BUCKET, S3_PREFIX, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY name, in the environment or,\n' +
      'in dev, in .env. Then deletes the backups there older than BACKUP_KEEP_DAYS.\n' +
      "It's always the app's own folder: to move data to another instance, run tiny restore --from <prefix> there.\n" +
      "If the folder has another instance's backups, it's made this app's, once confirmed (or with --yes).\n" +
      'In production, the app does the same each BACKUP_EVERY_HOURS.',
    build: true,
    run: backup,
  },
  restore: {
    hint: "replace the app's data with a backup from S3",
    args: '[backup] [--from <prefix>] [--undo] [--yes]',
    options: ['from', 'undo', 'yes'],
    positionals: 1,
    description:
      'Downloads a backup, picked from a list, named, or with --yes the latest, checks it, and has the app swap it in\n' +
      'when it next starts, within a day. In production, it asks whether to restart the app now (--yes does).\n' +
      "--from <prefix>: from another instance's folder in the bucket, such as production's in development.\n" +
      '--undo: put back what the last restore replaced, which is kept for a week.',
    build: true,
    run: restore,
  },
  purge: {
    hint: "delete the app's data (.tiny)",
    args: '[--yes]',
    options: ['yes'],
    description:
      'Deletes .tiny, the database included, once confirmed (or with --yes).\n' +
      'The migrations rerun from the start when the app starts again.',
    run: purge,
  },
};
