import { cancel, isCancel, log, outro, select, spinner } from '@clack/prompts';
import path from 'node:path';
import { withApp } from '../../app.js';
import { writeAppTypes } from '../types.js';
import { applyScaffold } from './apply.js';
import { REPOSITORY } from './github.js';
import { loadScaffolds, SCAFFOLDS_FILE, type Scaffold, type Scaffolds } from './schema.js';

/** Describes one scaffold: its label, name, kind, files and the thumbnails it needs. */
const describe = (name: string, { label, kind, files, thumbnails }: Scaffold) => {
  const lines = [label, `  name: ${name} (${kind})`];
  for (const [group, paths] of Object.entries(files)) {
    for (const file of paths) {
      lines.push(`  ${group}: ${file}`);
    }
  }
  if (thumbnails.length > 0) {
    lines.push(`  thumbnails: ${thumbnails.join(', ')}`);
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
  const choice = await select({
    message: 'Pick a scaffold',
    options: Object.entries(list).map(([value, { label }]) => {
      return { value, label, hint: value };
    }),
    showInstructions: false,
  });
  if (isCancel(choice)) {
    cancel('Cancelled');
    process.exit(0);
  }
  return choice;
};

/**
 * Loads the sections an app can scaffold from tiny's repository on GitHub, and adds the one named or picked from them
 * to the app; then migrates and writes the app's tables' types (as `tiny types`). Without a terminal to ask in, and
 * no name, only shows them all.
 */
export async function scaffolds(args: string[]) {
  const progress = spinner();
  progress.start(`Loading ${SCAFFOLDS_FILE} from ${REPOSITORY}`);
  let list: Scaffolds;
  try {
    list = await loadScaffolds();
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
  progress.stop(`Loaded ${SCAFFOLDS_FILE} from ${REPOSITORY}`);

  const [name] = args;
  if (name === undefined && !process.stdin.isTTY) {
    for (const [each, scaffold] of Object.entries(list)) {
      log.message(describe(each, scaffold));
    }
    outro(`${Object.keys(list).length} scaffolds`);
    return;
  }

  const root = await withApp(async (vite) => vite.config.root);
  const chosen = await chooseScaffold(list, name);
  const scaffold = list[chosen];
  log.message(describe(chosen, scaffold));
  await applyScaffold(root, chosen, scaffold);
  if (scaffold.files.migrations.length > 0) {
    // Loaded again: with the migrations just added
    const types = await withApp(writeAppTypes);
    log.step(`Migrated, and generated ${path.relative(root, types)}`);
  }
  outro(`Scaffolded ${chosen}`);
}
