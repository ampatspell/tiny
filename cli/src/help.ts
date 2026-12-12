// `tiny --help`, `tiny <command> --help` and `tiny <group> [command] --help`: plain text on stdout.
import { groupCommands, isGroup, type Command, type Group } from './commands/index.js';
import { text } from './utils.js';

const HELP_FLAGS = ['-h', '--help'];

/** Whether `args` ask for help. */
export const isHelp = (args: string[]) => {
  return args.some((arg) => HELP_FLAGS.includes(arg));
};

/** `rows`, `[usage, hint]`, as aligned lines. */
const table = (rows: string[][]) => {
  const width = Math.max(...rows.map(([left]) => left.length));
  return rows.map(([left, right]) => `  ${left.padEnd(width)}  ${right}`);
};

const usage = (name: string, entry: Command | Group) => {
  if (isGroup(entry)) {
    return `${name} <command>`;
  }
  return entry.args ? `${name} ${entry.args}` : name;
};

/** Usage of `tiny`: every command and group, with its arguments and hint. */
const help = (commands: Record<string, Command | Group>) => {
  const rows = Object.entries(commands).map(([name, entry]) => [usage(name, entry), entry.hint]);
  const output = text`
    Usage: tiny [command] [options]

    Commands:
    ${table(rows).join('\n')}

    Options:
      -h, --help  show help (for a command: tiny <command> --help)

    Run in a tiny app's directory. Without a command, pick one from a menu.
  `;
  return `${output}\n`;
};

/** Usage of a group: its commands, with their arguments and hints. */
const groupHelp = (name: string, group: Group, commands: Record<string, Command>) => {
  const rows = Object.entries(commands).map(([each, command]) => [usage(each, command), command.hint]);
  const output = text`
    Usage: tiny ${name} <command> [options]

    ${group.description ?? group.hint}

    Commands:
    ${table(rows).join('\n')}

    For a command: tiny ${name} <command> --help
  `;
  return `${output}\n`;
};

/** Usage of one command; `name` is a group's command's with the group's (`generate migration`). */
const commandHelp = (name: string, command: Command) => {
  const output = text`
    Usage: tiny ${usage(name, command)}

    ${command.description ?? command.hint}
  `;
  return `${output}\n`;
};

/**
 * Help about what `names` (`tiny <names…> --help`) name: a command, a group, or else `tiny` itself. A group's help,
 * or its command's, loads the commands it loads.
 */
export const helpFor = async (commands: Record<string, Command | Group>, names: string[]) => {
  const [name, sub] = names;
  if (name === undefined || !Object.hasOwn(commands, name)) {
    return help(commands);
  }
  const entry = commands[name];
  if (!isGroup(entry)) {
    return commandHelp(name, entry);
  }
  if (sub !== undefined && Object.hasOwn(entry.commands, sub)) {
    return commandHelp(`${name} ${sub}`, entry.commands[sub]);
  }
  const subcommands = await groupCommands(entry);
  if (sub !== undefined && Object.hasOwn(subcommands, sub)) {
    return commandHelp(`${name} ${sub}`, subcommands[sub]);
  }
  return groupHelp(name, entry, subcommands);
};
