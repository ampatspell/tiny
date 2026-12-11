import { log, outro, select, spinner } from '@clack/prompts';
import { orExit } from '../../prompts.js';
import { applyScaffold } from './apply.js';
import { generate } from './generators/index.js';
import { REPOSITORY } from './github.js';
import {
  describeFileEntry,
  isMigration,
  loadScaffolds,
  SCAFFOLDS_FILE,
  someScaffold,
  type Scaffold,
  type Scaffolds,
} from './schema.js';

/** Describes one scaffold: its label, name, kind and what it adds; those it's made of, indented. */
const describe = (name: string, scaffold: Scaffold, indent = ''): string => {
  const lines = [`${indent}${scaffold.label}`, `${indent}  name: ${name} (${scaffold.kind})`];
  switch (scaffold.kind) {
    case 'generate': {
      lines.push(`${indent}  generator: ${scaffold.generator}`);
      break;
    }
    case 'compound': {
      for (const [each, nested] of Object.entries(scaffold.scaffolds)) {
        lines.push(describe(each, nested, `${indent}  `));
      }
      break;
    }
    default: {
      for (const entry of scaffold.files) {
        lines.push(`${indent}  ${isMigration(entry) ? 'migration' : 'file'}: ${describeFileEntry(entry)}`);
      }
      const thumbnails = scaffold.thumbnails ?? [];
      if (thumbnails.length > 0) {
        lines.push(`${indent}  thumbnails: ${thumbnails.join(', ')}`);
      }
    }
  }
  return lines.join('\n');
};

/** The scaffold named `name`, or the one picked from the list (asked for). */
const chooseScaffold = async (list: Scaffolds, name: string | undefined) => {
  if (name !== undefined) {
    if (!Object.hasOwn(list, name)) {
      throw new Error(`No scaffold named ${name}: ${Object.keys(list).join(', ')}`);
    }
    return name;
  }
  return orExit(
    await select({
      message: 'Pick a scaffold',
      options: Object.entries(list).map(([value, { label }]) => {
        return { value, label, hint: value };
      }),
      showInstructions: false,
    }),
  );
};

/** Whether `scaffold` adds migrations, and doesn't write the types itself (with the `types` generator). */
const needsTypes = (scaffold: Scaffold) => {
  const migrates = someScaffold(scaffold, (each) => {
    return each.kind !== 'generate' && each.kind !== 'compound' && each.files.some(isMigration);
  });
  const writesTypes = someScaffold(scaffold, (each) => {
    return each.kind === 'generate' && each.generator === 'types';
  });
  return migrates && !writesTypes;
};

/** Loads the scaffolds from tiny's repository on GitHub. */
const fetchScaffolds = async () => {
  const progress = spinner();
  progress.start(`Loading ${SCAFFOLDS_FILE} from ${REPOSITORY}`);
  try {
    const list = await loadScaffolds();
    progress.stop(`Loaded ${SCAFFOLDS_FILE} from ${REPOSITORY}`);
    return list;
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
};

/**
 * Adds the scaffold `name` from `list` to the app in the working directory; then, if it added migrations, migrates
 * and writes the app's tables' types (as `tiny types`).
 */
const runScaffold = async (list: Scaffolds, name: string) => {
  const scaffold = list[name];
  const root = process.cwd();
  log.message(describe(name, scaffold));
  await applyScaffold(root, name, scaffold);
  if (needsTypes(scaffold)) {
    // The app loaded now: with the migrations just added
    await generate(root, 'types');
  }
};

/**
 * Loads the sections an app can scaffold from tiny's repository on GitHub, and adds the one named or picked from them
 * to the app. Without a terminal to ask in, and no name, only shows them all.
 */
export const scaffolds = async (args: string[]) => {
  const list = await fetchScaffolds();
  const [name] = args;
  if (name === undefined && !process.stdin.isTTY) {
    for (const [each, scaffold] of Object.entries(list)) {
      log.message(describe(each, scaffold));
    }
    outro(`${Object.keys(list).length} scaffolds`);
    return;
  }
  const chosen = await chooseScaffold(list, name);
  await runScaffold(list, chosen);
  outro(`Scaffolded ${chosen}`);
};
