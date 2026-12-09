import '$app/server'; // throws if imported on the client
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import {
  createTinyServer,
  type DatabaseService,
  type DB as ServerDB,
  type FilesService,
  type UsersService,
} from '@tiny/server';
import path from 'node:path';
import { migrations, thumbnails } from 'virtual:tiny/server';

/** A new random id, as the server's own (`GZzHgqNYEZMNPaZq8xi1`): for an item an editor's `create` adds. */
export { createId } from '@tiny/server';

/**
 * Filled in by the app's generated types (`tiny types` writes `src/tiny/database.ts`):
 *
 *   declare module '@tiny/admin/server' {
 *     interface Register { db: DB }
 *   }
 *
 * so `createTiny()`'s `database.db` has the app's tables as well as the server's.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

/** The app's database type: its own tables and the server's, or only the server's until registered. */
export type TinyDB = Register extends { db: infer DB extends ServerDB } ? DB : ServerDB;

declare global {
  // SvelteKit's way of typing `event.locals`
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace App {
    interface Locals {
      /** The database service, from `createTiny()`'s `handle`; typed with the app's tables. */
      database: DatabaseService<TinyDB>;
      /** The files service, from `createTiny()`'s `handle`. */
      files: FilesService;
    }
  }
}

export interface Tiny {
  /**
   * The admin's server hook: puts the database and files services on `event.locals.database` and
   * `event.locals.files`. Compose
   * with your own hooks using `sequence()`, before those that use it.
   */
  handle: Handle;
  /**
   * The admin's server error hook: logs unknown errors and remote functions' invalid arguments with the request
   * they failed, and leaves the client SvelteKit's defaults. Export it as `handleError`, or call it from your own.
   */
  handleError: HandleServerError;
  /** The database service (`.local/database.sqlite`), migrated; typed with the app's tables. */
  database: DatabaseService<TinyDB>;
  /** Files (`.local/files`). */
  files: FilesService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
}

let tiny: Promise<Tiny> | undefined;

/**
 * Sets up the admin's server side: opens the database and runs pending migrations, once:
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

async function open(): Promise<Tiny> {
  // The app's tables are registered from its own migrations' types (`tiny types`)
  const server = await createTinyServer<TinyDB>({
    // The app's root in dev (Vite's root), wherever `node build` runs in production
    directory: path.resolve('.local'),
    migrations,
    // From `src/tiny/thumbnails.ts`
    thumbnails,
  });

  const { database, files, users } = server;

  const handle: Handle = ({ event, resolve }) => {
    event.locals.database = database;
    event.locals.files = files;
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
