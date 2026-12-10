// `tiny <command> <args…>` runs a command; plain `tiny` asks which; `--help` tells.
import { cancel, intro, isCancel, log, select } from '@clack/prompts';
import { commands } from './commands/index.js';
import { commandHelp, help, isHelp } from './help.js';

let [name, ...args] = process.argv.slice(2);

// `tiny --help`, `tiny help`, `tiny <command> --help`
if (name === 'help' || (name !== undefined && isHelp([name]))) {
  const about = args[0];
  process.stdout.write(
    about !== undefined && Object.hasOwn(commands, about) ? commandHelp(about, commands[about]) : help(commands),
  );
  process.exit(0);
}
if (name !== undefined && Object.hasOwn(commands, name) && isHelp(args)) {
  process.stdout.write(commandHelp(name, commands[name]));
  process.exit(0);
}

intro('Tiny');

const fromMenu = name === undefined && process.stdin.isTTY;

if (fromMenu) {
  const choice = await select({
    message: 'Pick a task',
    options: Object.entries(commands).map(([value, { hint }]) => ({ value, label: value, hint })),
    showInstructions: false,
  });
  if (isCancel(choice)) {
    cancel('Cancelled');
    process.exit(0);
  }
  name = choice;
  args = [];
}

const command = name !== undefined && Object.hasOwn(commands, name) ? commands[name] : undefined;

if (!command) {
  if (name !== undefined) {
    log.error(`Unknown command: ${name}`);
  }
  cancel(`Usage: tiny <${Object.keys(commands).join('|')}> (tiny --help for more)`);
  process.exit(1);
}

try {
  await command.run(args, { fromMenu });
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) {
    log.error(String(error.cause));
  }
  cancel('Failed');
  process.exit(1);
}
