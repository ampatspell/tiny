// `tiny <command> <args…>` runs a command, `tiny <group> <command> <args…>` one of a group's; plain `tiny` (or
// `tiny <group>`) asks which; `--help` tells.
import { cancel, intro, log, select } from '@clack/prompts';
import { buildCommands, commands as all, groupCommands, isGroup, type Command, type Group } from './commands/index.js';
import { assertApp, isBuild } from './app.js';
import { helpFor, isHelp } from './help.js';
import { orExit } from './prompts.js';

const argv = process.argv.slice(2);

// A production build has no source to load the app from: only the commands that don't need it
const build = isBuild(process.cwd());
const commands = build ? buildCommands(all) : all;

// `tiny --help`, `tiny help [command]`, `tiny <command> --help`, `tiny <group> [command] --help`
if (argv[0] === 'help' || isHelp(argv)) {
  const names = argv[0] === 'help' ? argv.slice(1) : argv.filter((arg) => !isHelp([arg]));
  process.stdout.write(await helpFor(commands, names));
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

/** Ends `tiny` with `usage`, saying `name` (if given) is unknown. */
const unknown = (name: string | undefined, usage: string): never => {
  if (name !== undefined) {
    log.error(`Unknown command: ${name}`);
  }
  cancel(`${usage} (tiny --help for more)`);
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

/** The command `name` and `args` run, asking for a group's command if they don't name one; and its arguments. */
const resolve = async (name: string | undefined, args: string[]) => {
  const entry = name !== undefined && Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (!entry && build && name !== undefined && Object.hasOwn(all, name)) {
    return unknown(undefined, `tiny ${name} needs the app's source (src and its Vite config), not its build`);
  }
  if (!entry) {
    return unknown(name, `Usage: tiny <${Object.keys(commands).join('|')}>`);
  }
  if (!isGroup(entry)) {
    return { command: entry, args };
  }
  let [sub, ...rest] = args;
  // One of its own runs without loading the rest
  if (sub !== undefined && Object.hasOwn(entry.commands, sub)) {
    return { command: entry.commands[sub], args: rest };
  }
  const subcommands = await groupCommands(entry);
  if (sub === undefined && process.stdin.isTTY) {
    sub = await pick(`Pick what to ${name}`, subcommands);
    rest = [];
  }
  if (sub === undefined || !Object.hasOwn(subcommands, sub)) {
    return unknown(sub, `Usage: tiny ${name} <${Object.keys(subcommands).join('|')}>`);
  }
  return { command: subcommands[sub], args: rest };
};

const resolved = await resolve(name, args);

try {
  await resolved.command.run(resolved.args, { fromMenu });
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) {
    log.error(String(error.cause));
  }
  cancel('Failed');
  process.exit(1);
}
