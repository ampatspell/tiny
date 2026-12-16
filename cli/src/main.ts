// `tiny <command> <args…>` runs a command, `tiny <group> <command> <args…>` one of a group's; plain `tiny` (or
// `tiny <group>`) asks which; `--help` tells.
import { cancel, intro, log, select } from '@clack/prompts';
import { buildCommands, commands as all, isGroup, type Command, type Group } from './commands/index.js';
import { readArgs } from './args.js';
import { assertApp, isBuild } from './app.js';
import { helpFor, isHelp, usage } from './help.js';
import { orExit } from './prompts.js';

const argv = process.argv.slice(2);

// A production build has no source to load the app from: only the commands that don't need it
const build = isBuild(process.cwd());
const commands = build ? buildCommands(all) : all;

// `tiny --help`, `tiny help [command]`, `tiny <command> --help`, `tiny <group> [command] --help`
if (argv[0] === 'help' || isHelp(argv)) {
  const names = argv[0] === 'help' ? argv.slice(1) : argv.filter((arg) => !isHelp([arg]));
  process.stdout.write(helpFor(commands, names));
  process.exit(0);
}

/** Asks which of `entries` to run. */
const pick = async <T extends Command | Group>(message: string, entries: Record<string, T>) => {
  return orExit(
    await select({
      message,
      options: Object.entries(entries).map(([value, { hint }]) => ({ value, label: value, hint })),
      showInstructions: false,
    }),
  );
};

/** Ends `tiny` with `message`, such as its usage, saying `name` (if given) is unknown. */
const unknown = (name: string | undefined, message: string): never => {
  if (name !== undefined) {
    log.error(`Unknown command: ${name}`);
  }
  cancel(`${message} (tiny --help for more)`);
  process.exit(1);
};

intro('Tiny');

try {
  assertApp(process.cwd());
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  cancel('Failed');
  process.exit(1);
}

let [name, ...args] = argv;

const fromMenu = name === undefined && process.stdin.isTTY;

if (fromMenu) {
  name = await pick('Pick a task', commands);
  args = [];
}

/**
 * The command `name` and `args` run, asking for a group's command if they don't name one; its full name, with its
 * group's; and its arguments.
 */
const resolve = async (name: string | undefined, args: string[]) => {
  const entry = name !== undefined && Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (!entry && build && name !== undefined && Object.hasOwn(all, name)) {
    return unknown(
      undefined,
      `tiny ${name} runs where the app's source is (src and its Vite config), not in its build`,
    );
  }
  if (name === undefined || !entry) {
    return unknown(name, `Usage: tiny <${Object.keys(commands).join('|')}>`);
  }
  if (!isGroup(entry)) {
    return { command: entry, fullName: name, args };
  }
  let [sub, ...rest] = args;
  const subcommands = entry.commands;
  if (sub === undefined && process.stdin.isTTY) {
    sub = await pick(`Pick what to ${name}`, subcommands);
    rest = [];
  }
  if (sub === undefined || !Object.hasOwn(subcommands, sub)) {
    return unknown(sub, `Usage: tiny ${name} <${Object.keys(subcommands).join('|')}>`);
  }
  return { command: subcommands[sub], fullName: `${name} ${sub}`, args: rest };
};

const { command, fullName, args: given } = await resolve(name, args);

/** What `command` is given. Ends `tiny` with its usage if that has anything it doesn't take, before it does anything. */
const readGiven = () => {
  try {
    return readArgs(given, command);
  } catch (error) {
    log.error(error instanceof Error ? error.message : String(error));
    cancel(`Usage: tiny ${usage(fullName, command)}`);
    process.exit(1);
  }
};

const parsed = readGiven();

try {
  await command.run(parsed, { fromMenu });
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) {
    log.error(String(error.cause));
  }
  cancel('Failed');
  process.exit(1);
}
