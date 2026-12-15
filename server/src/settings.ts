// What's set with environment variables alone, as `tiny` reads it in a production build too, which has no source.
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

/** Environment variables, by name. */
export type Environment = Record<string, string | undefined>;

export type ReadEnvironmentOptions = {
  /** Whether to read `.env` too: in dev, where nothing else puts it in `process.env`. */
  dotenv: boolean;
};

/** The environment of the app at `root`: `process.env`, over what's in its `.env` with `dotenv`. */
export const readEnvironment = (root: string, { dotenv }: ReadEnvironmentOptions): Environment => {
  const file = path.join(root, '.env');
  if (!dotenv || !fs.existsSync(file)) {
    return process.env;
  }
  return { ...parseEnv(fs.readFileSync(file, 'utf8')), ...process.env };
};

/** The whole number, 1 or more, that the variable `name` has; `fallback` if it isn't set, or is empty. */
const readCount = (environment: Environment, name: string, fallback: number) => {
  const value = environment[name]?.trim();
  if (!value) {
    return fallback;
  }
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(`[tiny] ${name} has to be a whole number, 1 or more, not "${value}"`);
  }
  return Number(value);
};

/** The settings in `environment`. Throws, naming the variable, if one makes no sense. */
export const readSettings = (environment: Environment) => {
  return {
    /** How many of the database's copies made before migrations are kept: `BACKUP_KEEP_MIGRATIONS`. */
    keepMigrations: readCount(environment, 'BACKUP_KEEP_MIGRATIONS', 5),
  };
};

/** What's set with environment variables. */
export type Settings = ReturnType<typeof readSettings>;
