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

/** The variables that turn backups to S3 on: all of them, or none. */
const S3_VARIABLES = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_PREFIX', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const;

/**
 * `prefix`, a folder in a bucket, without slashes around it. Throws, naming it as `name`, if it has other than letters,
 * digits, `-`, `_` and `.`, and `/` for a folder in another.
 *
 * @internal
 */
export const readPrefix = (name: string, prefix: string) => {
  const folders = prefix.replace(/^\/+|\/+$/g, '').split('/');
  if (!folders.every((folder) => /^[\w.-]+$/.test(folder) && !/^\.+$/.test(folder))) {
    throw new Error(`[tiny] ${name} has to be a folder's name, such as "portfolio", not "${prefix}"`);
  }
  return folders.join('/');
};

/** A bucket, the key that can use it, and the app's folder in it. */
export type S3Settings = {
  /** The service's URL: `S3_ENDPOINT`. */
  endpoint: string;
  /** `S3_REGION`; `us-east-1` without it. */
  region: string;
  /** `S3_BUCKET`. */
  bucket: string;
  /** The app's folder in the bucket: `S3_PREFIX`. */
  prefix: string;
  /** `S3_ACCESS_KEY_ID`. */
  accessKeyId: string;
  /** `S3_SECRET_ACCESS_KEY`. */
  secretAccessKey: string;
};

/** What's set with environment variables. */
export type Settings = {
  /** The bucket the app is backed up to, and the app's folder in it: `S3_…`. `undefined` if it isn't. */
  s3: S3Settings | undefined;
  /** Hours between backups to S3: `BACKUP_EVERY_HOURS`. */
  everyHours: number;
  /** Days a backup in S3 is kept: `BACKUP_KEEP_DAYS`. */
  keepDays: number;
  /** How many of the database's copies made before migrations are kept: `BACKUP_KEEP_MIGRATIONS`. */
  keepMigrations: number;
  /** Whether an app that can't open its database waits for `tiny restore`, instead of exiting: `TINY_WAIT_ON_ERROR`. */
  waitOnError: boolean;
  /** The time zone of the log's timestamps, `TINY_LOG_TIME_ZONE`. `undefined` for the local time, with its offset. */
  logTimeZone: string | undefined;
};

/** The bucket backups go to, and the app's folder in it; `undefined` if none is set. Throws if only some of it is. */
const readS3 = (environment: Environment): S3Settings | undefined => {
  const values = S3_VARIABLES.map((name) => environment[name]?.trim() ?? '');
  const missing = S3_VARIABLES.filter((_, index) => values[index] === '');
  if (missing.length === S3_VARIABLES.length) {
    return;
  }
  if (missing.length > 0) {
    const set = S3_VARIABLES.filter((name) => !missing.includes(name));
    const needed = missing.join(' and ');
    throw new Error(`[tiny] Backups to S3 also need ${needed}: set that too, or don't set ${set.join(' and ')} either`);
  }
  const [endpoint, bucket, prefix, accessKeyId, secretAccessKey] = values;
  if (!URL.canParse(endpoint) || !/^https?:$/.test(new URL(endpoint).protocol)) {
    throw new Error(`[tiny] S3_ENDPOINT has to be a URL, such as "https://s3.example.com", not "${endpoint}"`);
  }
  return {
    endpoint: endpoint.replace(/\/+$/, ''),
    region: environment['S3_REGION']?.trim() || 'us-east-1',
    bucket,
    prefix: readPrefix('S3_PREFIX', prefix),
    accessKeyId,
    secretAccessKey,
  };
};

/** Whether the variable `name` is `true`: not if it isn't set, or is empty. */
const readFlag = (environment: Environment, name: string) => {
  const value = environment[name]?.trim() || 'false';
  if (value !== 'true' && value !== 'false') {
    throw new Error(`[tiny] ${name} has to be "true" or "false", not "${value}"`);
  }
  return value === 'true';
};

/** The time zone that the variable `name` has; `undefined` if it isn't set, or is empty. */
const readTimeZone = (environment: Environment, name: string) => {
  const value = environment[name]?.trim();
  if (!value) {
    return;
  }
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: value });
  } catch {
    throw new Error(`[tiny] ${name} has to be a time zone, such as "Europe/Riga" or "UTC", not "${value}"`);
  }
  return value;
};

/** The settings in `environment`. Throws, naming the variable, if one makes no sense. */
export const readSettings = (environment: Environment): Settings => {
  return {
    s3: readS3(environment),
    everyHours: readCount(environment, 'BACKUP_EVERY_HOURS', 24),
    keepDays: readCount(environment, 'BACKUP_KEEP_DAYS', 30),
    keepMigrations: readCount(environment, 'BACKUP_KEEP_MIGRATIONS', 5),
    waitOnError: readFlag(environment, 'TINY_WAIT_ON_ERROR'),
    logTimeZone: readTimeZone(environment, 'TINY_LOG_TIME_ZONE'),
  };
};
