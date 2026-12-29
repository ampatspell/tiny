// Logging of the server's operations to the console: off unless asked for (`logging`).
import type { LogEvent } from 'kysely';
import { styleText } from 'node:util';
import { Secret } from './database/sql.js';
import { withTimestamp } from './timestamps.js';

/** What the server logs as it happens, and in which time zone: each of the four is logged unless it's `false`. */
export type Logging = {
  /** Each query: its SQL with its parameters, how long it took, and its error if it failed. */
  database?: boolean;
  /** Each file saved, read, deleted and swept. */
  files?: boolean;
  /** Each event pushed to browsers: its type, who it's for and how many connections got it, not its data. */
  events?: boolean;
  /** Each request: logged by `@ampatspell/tiny`, as this package doesn't handle them. */
  http?: boolean;
  /** The time zone of the time each message starts with, such as `Europe/Riga`. @default the local one, with its offset */
  timezone?: string;
};

/** `true` logs everything, `false` nothing, and an object all that isn't `false` in it. */
export type LoggingOption = boolean | Logging;

/**
 * `option` with each scope `true` or `false`, and its time zone, if it has one.
 *
 * @internal
 */
export const resolveLogging = (option: LoggingOption = false) => {
  const isLogged = option !== false;
  const logging: Logging = typeof option === 'object' ? option : {};
  const { database = isLogged, files = isLogged, events = isLogged, http = isLogged, timezone } = logging;
  return { database, files, events, http, timezone };
};

type Color = Parameters<typeof styleText>[0];

/**
 * `text` in `color`, if the console shows colors (not with `NO_COLOR`, or piped).
 *
 * @internal
 */
export const paint = (color: Color, text: string) => {
  return styleText(color, text, { stream: process.stdout });
};

/** Writes a line of `scope`: `[tiny] files  saved …`. */
export type Log = (message: string) => void;

/**
 * Logs `line` as it is, after the time once a server is made.
 *
 * @internal
 */
export const logLine: Log = (line) => {
  console.log(withTimestamp(line));
};

const SCOPE_WIDTH = 6;

/**
 * A log for `scope`, in `color`; one that writes nothing unless `enabled`.
 *
 * @internal
 */
export const createLog = (scope: string, color: Color, enabled: boolean): Log => {
  if (!enabled) {
    return () => {};
  }
  const name = paint(color, scope.padEnd(SCOPE_WIDTH));
  return (message) => {
    console.log(`${paint('dim', withTimestamp('[tiny]'))} ${name} ${message}`);
  };
};

/**
 * Logs what backups to S3 and restores do, whatever `logging` is: they're rare, and worth knowing of.
 *
 * @internal
 */
export const logBackup = createLog('backup', 'green', true);

/** `bytes` for people: `512 B`, `34.2 KB`, `2.4 MB`. */
export const formatSize = (bytes: number) => {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return unit === 0 ? `${size} ${units[unit]}` : `${size.toFixed(1)} ${units[unit]}`;
};

/** Durations from this long are yellow, … */
const SLOW = 10;
/** … and from this long red. */
const VERY_SLOW = 100;

/**
 * `milliseconds`, right-aligned, colored by how slow it is.
 *
 * @internal
 */
export const formatDuration = (milliseconds: number) => {
  const text = `${milliseconds.toFixed(1)}ms`.padStart(7);
  if (milliseconds >= VERY_SLOW) {
    return paint('red', text);
  }
  if (milliseconds >= SLOW) {
    return paint('yellow', text);
  }
  return paint('dim', text);
};

/** Longer strings are cut short. */
const MAX_STRING = 80;

/** A query's parameter as SQL would show it: `'text'`, `42`, `null`, `<blob 2.4 MB>`, a secret's `<password>`. */
const formatParameter = (value: unknown) => {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'string') {
    const text = value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value;
    return `'${text.replaceAll("'", "''")}'`;
  }
  if (value instanceof Secret) {
    return `<${value.label}>`;
  }
  if (value instanceof Uint8Array) {
    return `<blob ${formatSize(value.byteLength)}>`;
  }
  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value) ?? String(value);
};

/** `in (…)` lists longer than this show only their first few values. */
const MAX_LIST = 5;

/** `values`, comma-separated: the first few of a long list, then how many more. */
const formatList = (values: string[]) => {
  if (values.length <= MAX_LIST) {
    return values.join(', ');
  }
  return `${values.slice(0, MAX_LIST - 1).join(', ')}, ${paint('dim', `… ${values.length - (MAX_LIST - 1)} more`)}`;
};

/** An `in` list of placeholders, ` in (?, ?, ?)`, or one placeholder. */
const PLACEHOLDERS = / in \(\?(?:, \?)*\)|\?/g;

/**
 * `sql` with its `parameters` in place of its `?`s, and long `in (…)` lists shortened; after it if they don't match
 * (e.g. a `?` in a string).
 */
const formatQuery = (sql: string, parameters: readonly unknown[]) => {
  const values = parameters.map((parameter) => {
    return paint('green', formatParameter(parameter));
  });
  if (sql.split('?').length - 1 !== values.length) {
    return values.length > 0 ? `${sql} ${paint('dim', '←')} ${formatList(values)}` : sql;
  }
  let next = 0;
  return sql.replace(PLACEHOLDERS, (placeholders) => {
    const count = placeholders === '?' ? 1 : placeholders.split('?').length - 1;
    const list = values.slice(next, next + count);
    next += count;
    return placeholders === '?' ? list[0] : ` in (${formatList(list)})`;
  });
};

/** Kysely's `log`: each query, or its error, to `log`. */
export const createQueryLogger = (log: Log) => {
  return (event: LogEvent) => {
    const query = formatQuery(event.query.sql, event.query.parameters);
    const duration = formatDuration(event.queryDurationMillis);
    if (event.level === 'error') {
      const message = event.error instanceof Error ? event.error.message : String(event.error);
      log(`${duration} ${paint('red', '✗')} ${query} ${paint('red', `— ${message}`)}`);
    } else {
      log(`${duration}   ${query}`);
    }
  };
};
