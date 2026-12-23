// A `tiny generate` command: what it asks for (a name, if it needs one), and what it writes into the app.
import { log, outro, text } from '@clack/prompts';
import path from 'node:path';
import { withApp } from '../../app.js';
import { formatApp } from '../../format.js';
import { orExit } from '../../prompts.js';
import { writeAppTypes } from '../types.js';
import type { Command } from '../index.js';
import { capitalize } from './templates.js';
import { createWorkspace, type Workspace } from './workspace.js';

/** The name a generator asks for, if it isn't given: what it's for, and what it may be. */
export type NameOption = {
  /** Its name in usage and `--help`: `name` or `description`. */
  label: string;
  /** Suggested when it's asked for. */
  placeholder: string;
  /** Why `name` can't be one, or `undefined` if it can. */
  validate?: (name: string) => string | undefined;
};

/** What a generator runs with. */
export type GeneratorContext = {
  workspace: Workspace;
  /** The name it's given or asked for; `undefined` for one that takes none. */
  name: string | undefined;
  /** What one of its items is called, if `--item` says; `undefined` for one that doesn't take it. */
  item: string | undefined;
};

/** A `tiny generate <name>` command. */
export type Generator = {
  /** Shown next to it in the menu and in `--help`. */
  hint: string;
  /** More about it, for `tiny generate <name> --help`. */
  description: string;
  /** The name it asks for when it isn't given. Without one, it runs at once, asking nothing. */
  name?: NameOption;
  /** Whether it copies files the app may already have: then it takes `--overwrite`, to replace them without asking. */
  overwrites?: boolean;
  /** Whether it names its items, and takes `--item` for what one is called. */
  hasItems?: boolean;
  /** Writes into the app. */
  run: (context: GeneratorContext) => Promise<void> | void;
};

/** Lower case letters and digits, starting with a letter: a resource's or an email's name. */
export const isIdentifier = (name: string) => {
  return /^[a-z][a-z0-9]*$/.test(name);
};

/** Runs the pending migrations and writes the app's tables' types, as `tiny types`: the app loaded as it is now. */
export const writeTypes = async (root: string) => {
  const file = await withApp(writeAppTypes);
  log.step(`Migrated, and generated ${path.relative(root, file)}`);
};

/** The name `generator`, `tiny generate <command>`, is given as `words`, or asked for; `undefined` if it takes none. */
const resolveName = async (command: string, option: NameOption | undefined, words: string[]) => {
  if (!option) {
    return undefined;
  }
  let name = words.join(' ').trim();
  if (!name && process.stdin.isTTY) {
    const message = capitalize(option.label);
    name = orExit(await text({ message, placeholder: option.placeholder })).trim();
  }
  if (!name) {
    throw new Error(`A ${option.label} is required: tiny generate ${command} <${option.label}>`);
  }
  const invalid = option.validate?.(name);
  if (invalid) {
    throw new Error(invalid);
  }
  return name;
};

/** About `--overwrite`, for the `--help` of the generators that take it. */
const OVERWRITE_HELP = [
  "--overwrite: replaces the files the app already has with the template's, the app's changes included, asking",
  'nothing. Without it, and without a terminal to ask in, they are kept.',
].join('\n');

/**
 * `generator` as the command `tiny generate <command> [name]`: asks for its name if it takes one and isn't given it,
 * runs it, then, if it wrote migrations, migrates and writes the app's tables' types (as `tiny types`), and last,
 * formats the app.
 */
export const generatorCommand = (command: string, generator: Generator): Command => {
  const { hint, description, name: option, overwrites = false, hasItems = false } = generator;
  const args = [option && `[${option.label}]`, hasItems && '[--item <name>]', overwrites && '[--overwrite]']
    .filter(Boolean)
    .join(' ');
  return {
    hint,
    args: args === '' ? undefined : args,
    description: overwrites ? `${description}\n\n${OVERWRITE_HELP}` : description,
    options: ([overwrites && 'overwrite', hasItems && 'item'] as const).filter((name) => name !== false),
    // A migration's description may be many words
    positionals: option ? Infinity : 0,
    run: async ({ positionals, overwrite, item }) => {
      const name = await resolveName(command, option, positionals);
      const workspace = createWorkspace(process.cwd(), { overwrite });
      await generator.run({ workspace, name, item });
      if (workspace.hasMigrations()) {
        // The app loaded now: with the migrations just added
        await writeTypes(workspace.root);
      }
      await formatApp(workspace.root);
      outro(name === undefined ? `Generated ${command}` : `Generated ${command} ${name}`);
    },
  };
};
