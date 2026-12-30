// What commands are given on the command line: the options and arguments each says it takes, anything else refused.
import { parseArgs } from 'node:util';

/** The options of all commands, for `parseArgs`. A command takes those it names in its `options`. */
const OPTIONS = {
  /** Opens the whole bucket, not only the app's folder. */
  'all': { type: 'boolean' },
  /** Takes another instance's folder in the bucket, its `S3_PREFIX`. */
  'from': { type: 'string' },
  /** What one of a list's items is called, such as `post`. */
  'item': { type: 'string' },
  /** How many days backups are kept. */
  'keep-days': { type: 'string' },
  /** Replaces the app's files that a generator would keep, or ask about. */
  'overwrite': { type: 'boolean' },
  /** A user's password. */
  'password': { type: 'string' },
  /** A user's role. */
  'role': { type: 'string' },
  /** Undoes what the command did last. */
  'undo': { type: 'boolean' },
  /** Asks nothing. */
  'yes': { type: 'boolean', short: 'y' },
} as const;

/** The name of an option a command may take. */
export type OptionName = keyof typeof OPTIONS;

/** What a command takes. */
export type Takes = {
  /** The options it takes; none without it. */
  options?: OptionName[];
  /** How many arguments it takes besides options, at most; none without it. */
  positionals?: number;
};

/** The options and arguments in `args`. Throws at any that a command which takes `takes` doesn't. */
export const readArgs = (args: string[], { options: names = [], positionals: max = 0 }: Takes) => {
  // Typed as if it had all of them: those it doesn't take are refused, so never set
  const options = Object.fromEntries(names.map((name) => [name, OPTIONS[name]])) as typeof OPTIONS;
  const { values, positionals } = parseArgs({ args, options, allowPositionals: max > 0 });
  if (positionals.length > max) {
    throw new Error(`Unexpected argument '${positionals[max]}'`);
  }
  return { ...values, positionals };
};

/** What a command runs with: its options, `undefined` if they aren't given, and its other arguments. */
export type Args = ReturnType<typeof readArgs>;
