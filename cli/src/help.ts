// `tiny --help` and `tiny <command> --help`: plain text on stdout.
import type { Command } from './commands/index.js';

const HELP_FLAGS = ['-h', '--help'];

/** Whether `args` ask for help. */
export const isHelp = (args: string[]) => {
  return args.some((arg) => HELP_FLAGS.includes(arg));
};

/** Usage of `tiny`: every command, with its arguments and hint. */
export const help = (commands: Record<string, Command>) => {
  const rows = Object.entries(commands).map(([name, command]) => [usage(name, command), command.hint]);
  const width = Math.max(...rows.map(([left]) => left.length));
  return [
    'Usage: tiny [command] [options]',
    '',
    'Commands:',
    ...rows.map(([left, right]) => `  ${left.padEnd(width)}  ${right}`),
    '',
    'Options:',
    '  -h, --help  show help (for a command: tiny <command> --help)',
    '',
    "Run in a tiny app's directory. Without a command, pick one from a menu.",
    '',
  ].join('\n');
};

/** Usage of one command. */
export const commandHelp = (name: string, command: Command) => {
  return [`Usage: tiny ${usage(name, command)}`, '', command.description ?? command.hint, ''].join('\n');
};

const usage = (name: string, command: Command) => {
  return command.args ? `${name} ${command.args}` : name;
};
