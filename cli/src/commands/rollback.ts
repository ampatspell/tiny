import { log, outro } from '@clack/prompts';
import { rollbackAppDatabase, withApp } from '../app.js';
import type { Args } from '../args.js';
import { confirmOrExit } from '../prompts.js';

/**
 * Undoes the app's latest migration with its `down`, having backed up the database, once confirmed: asked for, or with
 * `--yes`. It's then pending again.
 */
export const rollback = async ({ yes = false }: Args) => {
  const confirm = async (name: string) => {
    await confirmOrExit(
      yes,
      `Roll back ${name}, and lose the data its \`down\` drops?`,
      `Not rolling back ${name} without a confirmation: tiny rollback --yes`,
    );
  };
  const name = await withApp((vite) => rollbackAppDatabase(vite, confirm));
  if (name === undefined) {
    outro('No migration to roll back');
    return;
  }
  log.warn(
    'It runs again when the app starts or reloads, or with `tiny migrate` or `tiny types`: edit or delete it first',
  );
  outro(`Rolled back ${name}`);
};
