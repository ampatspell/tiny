// A `tiny generate` command: what it asks for (a name, if it needs one), and what it writes into the app.
import { log, outro, text } from '@clack/prompts';
import path from 'node:path';
import { withApp } from '../../app.js';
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
};

/** A `tiny generate <name>` command. */
export type Generator = {
  /** Shown next to it in the menu and in `--help`. */
  hint: string;
  /** More about it, for `tiny generate <name> --help`. */
  description: string;
  /** The name it asks for when it isn't given. Without one, it runs at once, asking nothing. */
  name?: NameOption;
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

/**
 * `generator` as the command `tiny generate <command> [name]`: asks for its name if it takes one and isn't given it,
 * runs it, then, if it wrote migrations, migrates and writes the app's tables' types (as `tiny types`).
 */
export const generatorCommand = (command: string, generator: Generator): Command => {
  const { hint, description, name: option } = generator;
  return {
    hint,
    args: option ? `[${option.label}]` : undefined,
    description,
    // A migration's description may be many words
    positionals: option ? Infinity : 0,
    run: async ({ positionals }) => {
      const name = await resolveName(command, option, positionals);
      const workspace = createWorkspace(process.cwd());
      await generator.run({ workspace, name });
      if (workspace.hasMigrations()) {
        // The app loaded now: with the migrations just added
        await writeTypes(workspace.root);
      }
      outro(name === undefined ? `Generated ${command}` : `Generated ${command} ${name}`);
    },
  };
};
