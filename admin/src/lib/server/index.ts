import '$app/server'; // throws if imported on the client
import type { Handle } from '@sveltejs/kit/hooks';
import { createTinyServer, type DatabaseService, type DB as ServerDB, type UsersService } from '@tiny/server';
import type { Kysely } from 'kysely';
import path from 'node:path';
import { migrations } from 'virtual:tiny/server';

/**
 * Filled in by the app's generated types (`tiny types` writes `src/tiny/database.ts`):
 *
 *   declare module '@tiny/admin/server' {
 *     interface Register { db: DB }
 *   }
 *
 * so `createTiny()`'s `db` has the app's tables as well as the server's.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

/** The app's database type: its own tables and the server's, or only the server's until registered. */
export type TinyDB = Register extends { db: infer DB extends ServerDB } ? DB : ServerDB;

export interface Tiny {
  /** The admin's server hook. Compose with your own hooks using `sequence()`. */
  handle: Handle;
  /** The database service (`.local/database.sqlite`), migrated. */
  database: DatabaseService;
  /** `database.db`, typed with the app's tables as well as the server's. */
  db: Kysely<TinyDB>;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
}

const noop: Handle = ({ event, resolve }) => {
  return resolve(event);
};

let tiny: Promise<Tiny> | undefined;

/**
 * Sets up the admin's server side: opens the database and runs pending migrations, once:
 * every call resolves to the same `Tiny`. Call it in `src/hooks.server.ts`:
 *
 *   const tiny = await createTiny();
 *   export const handle = tiny.handle; // or sequence(tiny.handle, …)
 *
 * and wherever the app needs the database, e.g. in a `+page.server.ts`:
 *
 *   const { db } = await createTiny();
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
  const server = await createTinyServer({
    // The app's root in dev (Vite's root), wherever `node build` runs in production
    directory: path.resolve('.local'),
    migrations,
  });

  return {
    handle: noop,
    database: server.database,
    // The app's tables are registered from its own migrations' types (`tiny types`)
    db: server.database.db as Kysely<TinyDB>,
    users: server.users,
  };
}
