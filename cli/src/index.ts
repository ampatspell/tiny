// `tiny <command> <args…>` runs a command; plain `tiny` asks which.
import { cancel, intro, isCancel, log, select } from '@clack/prompts';
import { commands } from './commands/index.js';

intro('tiny');

let [name, ...args] = process.argv.slice(2);
if (name === undefined && process.stdin.isTTY) {
  const choice = await select({
    message: 'Command',
    options: Object.entries(commands).map(([value, { hint }]) => ({ value, label: value, hint })),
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
  cancel(`Usage: tiny <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}

try {
  await command.run(args);
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) {
    log.error(String(error.cause));
  }
  cancel('Failed');
  process.exit(1);
}
