import { log, outro } from '@clack/prompts';
import { backUp, belongsTo, createBackupFolder, databaseFile, describeBackup } from '@ampatspell/tiny-server';
import fs from 'node:fs';
import { appSettings, databaseDirectory, requireS3 } from '../app.js';
import type { Args } from '../args.js';
import { confirmOrExit, showProgress } from '../prompts.js';

/** The number of days `--keep-days` has, if it's given. */
const readKeepDays = (value: string | undefined) => {
  if (value === undefined) {
    return;
  }
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(`--keep-days has to be a whole number, 1 or more, not "${value}"`);
  }
  return Number(value);
};

/**
 * Backs the app's data (`.tiny`) up to its folder in the bucket, as the running app's `backup` job does, and deletes
 * the backups there older than `--keep-days`, if that's given. Asks first, or takes `--yes`, if the folder has another
 * instance's backups.
 */
export const backup = async ({ yes = false, 'keep-days': days }: Args) => {
  const keepDays = readKeepDays(days);
  const root = process.cwd();
  const directory = databaseDirectory(root);
  const folder = createBackupFolder(requireS3(appSettings(root)));
  if (!fs.existsSync(databaseFile(directory))) {
    throw new Error(`No database at ${databaseFile(directory)} to back up yet`);
  }

  if (!belongsTo(directory, folder)) {
    const { backups } = await folder.list();
    if (backups.length > 0) {
      log.warn(`${folder.location} has ${backups.length} backup(s), not of this data`);
      await confirmOrExit(
        yes,
        'Back this data up there? It becomes the latest, and the others are deleted as they get old',
        "Not adding to another instance's backups without a confirmation: tiny backup --yes",
      );
    }
  }

  const result = await showProgress('Backing up', (onProgress) => {
    return backUp({ directory, folder, keepDays, onProgress });
  });
  if (result.pruneError !== undefined) {
    log.warn(`Deleting old backups failed: ${String(result.pruneError)}`);
  }
  outro(`Backed up ${describeBackup(result)}`);
};
