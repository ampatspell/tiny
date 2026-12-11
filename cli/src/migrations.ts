// The app's migrations' files: `<timestamp>_<description>.ts`, as `tiny generate migration` names them.
import fs from 'node:fs';
import path from 'node:path';
import { MIGRATIONS_DIR } from './paths.js';

/** `<timestamp>_<description>.ts`: its timestamp and description. */
const MIGRATION = /^(\d{14})_(.+)\.ts$/;

/** A migration timestamp: `date` in UTC, to the second (`YYYYMMDDHHMMSS`). */
const timestamp = (date: Date) => {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
};

/** The migration `description`'s file, timestamped `date`, in `directory` (the app's migrations'). */
export const migrationFile = (description: string, date = new Date(), directory = MIGRATIONS_DIR) => {
  return path.join(directory, `${timestamp(date)}_${description}.ts`);
};

/** The description of the migration `file` (a path, or its name); throws if it isn't named as a migration. */
export const migrationDescription = (file: string) => {
  const match = MIGRATION.exec(path.basename(file));
  if (!match) {
    throw new Error(`${file} isn't named as a migration: <timestamp>_<description>.ts`);
  }
  return match[2];
};

/** The app's migration `description` in `directory` (the app's migrations'), its path; `undefined` if it has none. */
export const findMigration = (root: string, description: string, directory = MIGRATIONS_DIR) => {
  const target = path.join(root, directory);
  if (!fs.existsSync(target)) {
    return;
  }
  const file = fs.readdirSync(target).find((each) => {
    return MIGRATION.exec(each)?.[2] === description;
  });
  return file === undefined ? undefined : path.join(directory, file);
};
