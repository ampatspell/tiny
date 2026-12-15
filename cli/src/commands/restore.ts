import { confirm, log, outro, select } from '@clack/prompts';
import {
  createBackupFolder,
  isRestartRequested,
  prepareRestore,
  readCounts,
  readPrefix,
  readReplaced,
  requestRestart,
  requestUndo,
  type Backup,
  type DataCounts,
} from '@ampatspell/tiny-server';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { appSettings, databaseDirectory, isBuild, requireS3 } from '../app.js';
import { confirmOrExit, orExit, showProgress } from '../prompts.js';

const USAGE = 'tiny restore [backup] [--from <prefix>] [--yes], or tiny restore --undo [--yes]';

/** How long a running app has to see that it's asked to restart: it looks each second. */
const RESTART_WITHIN_MS = 5000;

const readArgs = (args: string[]) => {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        from: { type: 'string' },
        undo: { type: 'boolean', default: false },
        yes: { type: 'boolean', short: 'y', default: false },
      },
    });
    if (positionals.length > 1 || (values.undo && (positionals.length > 0 || values.from !== undefined))) {
      throw new Error('Too many arguments');
    }
    return { ...values, name: positionals[0] };
  } catch (error) {
    throw new Error(`Usage: ${USAGE}`, { cause: error });
  }
};

/** `date` for people: `2026-12-15 03:00 UTC`. */
const formatDate = (date: Date) => {
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
};

const formatCounts = ({ users, files }: DataCounts) => {
  return `${users} user(s), ${files} file(s)`;
};

/** Logs how many users and files the app's data has, to compare with what's to replace it. */
const logCurrent = (directory: string) => {
  try {
    const counts = readCounts(directory);
    log.info(`The current data: ${counts ? formatCounts(counts) : 'none yet'}`);
  } catch (error) {
    log.warn(`The current data can't be read: ${error instanceof Error ? error.message : String(error)}`);
  }
};

/** The one of `backups`, the latest first, that's named `name`; or else asks which, or takes the latest with `--yes`. */
const pickBackup = async (backups: Backup[], name: string | undefined, isConfirmed: boolean) => {
  if (name !== undefined) {
    const backup = backups.find((backup) => backup.name === name);
    if (!backup) {
      throw new Error(`No backup ${name}: there are ${backups.map((backup) => backup.name).join(', ')}`);
    }
    return backup;
  }
  if (isConfirmed) {
    return backups[0];
  }
  if (!process.stdin.isTTY) {
    throw new Error('Not restoring without a confirmation: tiny restore --yes, for the latest backup');
  }
  return orExit(
    await select({
      message: 'Pick a backup',
      options: backups.map((backup, index) => {
        const label = formatDate(backup.date);
        return { value: backup, label: index === 0 ? `${label}, the latest` : label, hint: backup.name };
      }),
      maxItems: 10,
    }),
  );
};

/** Says when the data that's ready is swapped in, and asks whether to restart a production app for it now. */
const finish = async (directory: string, isConfirmed: boolean) => {
  if (!isBuild(process.cwd())) {
    outro('Ready: start the dev server within a day, or stop it and start it again, to swap it in');
    return;
  }
  const isRestarting = await (async () => {
    if (isConfirmed) {
      return true;
    }
    log.info('The app swaps it in as it starts. Docker starts it again by itself; run by hand, you have to');
    return orExit(await confirm({ message: 'Shut the app down now, to restart?' }));
  })();
  if (!isRestarting) {
    outro('Ready: it is swapped in when the app next starts, within a day');
    return;
  }
  // Said before, as a container stops with the app, and this command with it
  log.step(
    "Restarting the app, which swaps it in: in a container, this terminal closes. The app's log says how it went",
  );
  requestRestart(directory);
  for (let waited = 0; waited < RESTART_WITHIN_MS && isRestartRequested(directory); waited += 100) {
    await sleep(100);
  }
  if (isRestartRequested(directory)) {
    outro("Ready: the app isn't running here, so it is swapped in when it starts, within a day");
    return;
  }
  outro('Ready: the app is restarting, and its log says when it has swapped it in');
};

const undo = async (directory: string, args: string[], isConfirmed: boolean) => {
  const replaced = readReplaced(directory);
  if (!replaced) {
    throw new Error('No restore to undo: what one replaced is kept for a week');
  }
  logCurrent(directory);
  await confirmOrExit(
    args,
    `Put back the data that the restore on ${formatDate(replaced.replacedAt)} replaced?`,
    'Not undoing the restore without a confirmation: tiny restore --undo --yes',
  );
  await requestUndo(directory);
  await finish(directory, isConfirmed);
};

/**
 * Downloads a backup from the app's folder in the bucket, or another instance's with `--from`, for the app to swap in as
 * it next starts; asks whether to restart it now. With `--undo`, puts back what the last restore replaced.
 */
export const restore = async (args: string[]) => {
  const { name, from, undo: isUndo, yes } = readArgs(args);
  const root = process.cwd();
  const directory = databaseDirectory(root);
  if (isUndo) {
    await undo(directory, args, yes);
    return;
  }

  const s3 = requireS3(appSettings(root));
  const prefix = from === undefined ? s3.prefix : readPrefix('--from', from);
  const folder = createBackupFolder({ ...s3, prefix });
  const { backups } = await folder.list();
  if (backups.length === 0) {
    throw new Error(`No backups in ${folder.location}`);
  }
  const backup = await pickBackup(backups, name, yes);
  const { users, files } = await folder.readContents(backup.name);
  logCurrent(directory);
  log.info(`The backup of ${formatDate(backup.date)}: ${formatCounts({ users, files: files.length })}`);
  if (prefix !== s3.prefix) {
    log.info(`It's from ${prefix}: its users come along, with their passwords`);
  }
  await confirmOrExit(
    args,
    'Replace all of the current data with the backup? Nothing is merged, but it is kept for a week, for --undo',
    'Not restoring without a confirmation: tiny restore --yes',
  );

  const { downloaded } = await showProgress('Restoring', (onProgress) => {
    return prepareRestore({ directory, folder, name: backup.name, isOwner: prefix === s3.prefix, onProgress });
  });
  log.step(`Downloaded the database and ${downloaded} file(s): ${files.length - downloaded} were here already`);
  await finish(directory, yes);
};
