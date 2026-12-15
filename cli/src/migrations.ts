// The app's migrations' files: `<timestamp>_<description>.ts`, as `tiny generate migration` names them.
import fs from 'node:fs';
import path from 'node:path';
import { MIGRATIONS_DIR } from './paths.js';

/** `<timestamp>_<description>.ts`: its description captured. */
const MIGRATION = /^\d{14}_(.+)\.ts$/;

/** A migration timestamp: `date` in UTC, to the second (`YYYYMMDDHHMMSS`). */
const timestamp = (date: Date) => {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
};

/** The app's migration `description`'s file, timestamped `date`. */
export const migrationFile = (description: string, date: Date) => {
  return path.join(MIGRATIONS_DIR, `${timestamp(date)}_${description}.ts`);
};

/** The path of the app at `root`'s migration `description`; `undefined` if it has none. */
export const findMigration = (root: string, description: string) => {
  const directory = path.join(root, MIGRATIONS_DIR);
  if (!fs.existsSync(directory)) {
    return;
  }
  const file = fs.readdirSync(directory).find((each) => {
    return MIGRATION.exec(each)?.[1] === description;
  });
  return file === undefined ? undefined : path.join(MIGRATIONS_DIR, file);
};
