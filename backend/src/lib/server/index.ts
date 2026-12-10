// Throws if imported on the client
import { getRequestEvent } from '$app/server';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import {
  createTinyServer,
  type DatabaseService,
  type DB as ServerDB,
  type FilesService,
  type UsersService,
  version as serverVersion,
} from '@tiny/server';
import path from 'node:path';
import { styleText } from 'node:util';
import { version as backendVersion } from '@tiny/backend/package.json';
import { logging, migrations, thumbnails } from 'virtual:tiny/server';
// `Tiny.Register`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/** A new random id, as the server's own (`GZzHgqNYEZMNPaZq8xi1`): for an item an editor's `create` adds. */
export { createId } from '@tiny/server';

/** A user, without the password hash; and what adding or changing one rejects with when its email is used. */
export { EmailTakenError, type User } from '@tiny/server';

/** An array field's changes: their schema for a remote function, and a handler for each. */
export { arrayChanges, handleArrayChanges, type ArrayChange, type ArrayChangesHandler } from './array';

/** Kysely's types for an app's queries, e.g. a `where` callback: `(eb: ExpressionBuilder<DB, 'table'>) => OperandExpression<SqlBool>`. */
export type { ExpressionBuilder, OperandExpression, SqlBool } from '@tiny/server';

/**
 * The app's database type: its own tables and the server's, as registered in `Tiny.Register` (its `db`, from
 * `src/tiny/database.ts`), or only the server's until registered.
 */
export type TinyDB = Tiny.Register extends { db: infer DB extends ServerDB } ? DB : ServerDB;

declare global {
  // SvelteKit's way of typing `event.locals`
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace App {
    interface Locals {
      /** The database service, from `createTiny()`'s `handle`; typed with the app's tables. */
      database: DatabaseService<TinyDB>;
      /** The files service, from `createTiny()`'s `handle`. */
      files: FilesService;
      /** The users service, from `createTiny()`'s `handle`. */
      users: UsersService;
    }
  }
}

export interface Tiny {
  /**
   * The backend's server hook: puts the database, files and users services on `event.locals.database`,
   * `event.locals.files` and `event.locals.users`. Compose
   * with your own hooks using `sequence()`, before those that use it.
   */
  handle: Handle;
  /**
   * The backend's server error hook: logs unknown errors and remote functions' invalid arguments with the request
   * they failed, and leaves the client SvelteKit's defaults. Export it as `handleError`, or call it from your own.
   */
  handleError: HandleServerError;
  /** The database service (`.tiny/database.sqlite`), migrated; typed with the app's tables. */
  database: DatabaseService<TinyDB>;
  /** Files (`.tiny/files`). */
  files: FilesService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
}

/**
 * The app's database (Kysely, typed with its tables), for the request being handled: call it in a remote function, a
 * `load` or a `+server.ts` handler. Elsewhere on the server, `(await createTiny()).database.db`.
 */
// Typed explicitly: an inferred type would be fixed to the server's tables when the package is built
export const getDatabase = (): DatabaseService<TinyDB>['db'] => {
  return getRequestEvent().locals.database.db;
};

/** The files service, for the request being handled: as `getDatabase()`. */
export const getFiles = (): FilesService => {
  return getRequestEvent().locals.files;
};

/** The users service, for the request being handled: as `getDatabase()`. */
export const getUsers = (): UsersService => {
  return getRequestEvent().locals.users;
};

let tiny: Promise<Tiny> | undefined;

/**
 * Sets up the backend's server side: opens the database and runs pending migrations, once:
 * every call resolves to the same `Tiny`. Call it in `src/hooks.server.ts`:
 *
 *   const tiny = await createTiny();
 *   export const handle = tiny.handle; // or sequence(tiny.handle, …)
 *   export const handleError = tiny.handleError;
 *
 * Requests have the database as `event.locals.database` (`locals.database` in a `load` or
 * action); elsewhere on the server, `const { database } = await createTiny()`.
 */
export function createTiny(): Promise<Tiny> {
  tiny ??= open().catch((error: unknown) => {
    // Let a later call try again (e.g. after a failed migration is fixed)
    tiny = undefined;
    throw error;
  });
  return tiny;
}

type Color = Parameters<typeof styleText>[0];

/** `text` in `color`, if the console shows colors (not with `NO_COLOR`, or piped). */
const paint = (color: Color, text: string) => {
  return styleText(color, text, { stream: process.stdout });
};

/**
 * Vite's intro, for tiny: how long opening took, then the backend's and the server's versions and where the data is.
 *
 *   TINY  ready in 12 ms
 *
 *   ➜  Backend: v0.0.1
 *   ➜  Server:  v0.0.1
 *   ➜  Local:   /path/to/app/.tiny
 */
const logIntro = (milliseconds: number, directory: string) => {
  const rows = [
    ['Backend', `v${backendVersion}`],
    ['Server', `v${serverVersion}`],
    ['Local', directory],
  ];
  const width = Math.max(...rows.map(([label]) => label.length)) + 1;
  const lines = [
    '',
    `  ${paint(['bold', 'green'], 'TINY')}  ${paint('dim', 'ready in')} ${paint('bold', String(Math.round(milliseconds)))} ${paint('dim', 'ms')}`,
    '',
    ...rows.map(([label, value]) => {
      return `  ${paint('green', '➜')}  ${paint('bold', `${label}:`.padEnd(width))} ${paint('cyan', value)}`;
    }),
    '',
  ];
  console.log(lines.join('\n'));
};

async function open(): Promise<Tiny> {
  const started = performance.now();
  // The app's root in dev (Vite's root), wherever `node build` runs in production
  const directory = path.resolve('.tiny');
  // The app's tables are registered from its own migrations' types (`tiny types`)
  const server = await createTinyServer<TinyDB>({
    directory,
    migrations,
    // From `src/tiny/thumbnails.ts`
    thumbnails,
    // From `tiny({ logging })` in the app's Vite config
    logging,
  });

  logIntro(performance.now() - started, directory);

  const { database, files, users } = server;

  const handle: Handle = ({ event, resolve }) => {
    event.locals.database = database;
    event.locals.files = files;
    event.locals.users = users;
    return resolve(event);
  };

  const handleError: HandleServerError = (caught) => {
    const { event } = caught;
    const request = `${event.request.method} ${event.url.pathname}`;
    if (caught.kind === 'unknown') {
      console.error(`[tiny] ${request} failed:`, caught.error);
    } else if (caught.kind === 'validation') {
      const remote = caught.remote?.name ?? 'Remote function';
      console.error(`[tiny] ${request}: ${remote} was given invalid arguments:`, caught.issues);
    }
    // App errors (`error()`) and the framework's (404s, …) are expected: not logged. Nothing returned: the client
    // gets SvelteKit's defaults, `'Internal Error'` for an unknown error.
  };

  return { handle, handleError, database, files, users };
}
