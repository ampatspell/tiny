import '$app/server'; // throws if imported on the client
import type { Handle } from '@sveltejs/kit/hooks';
import { createTinyServer } from '@tiny/server';
import path from 'node:path';
import { migrations } from 'virtual:tiny/server';

export interface Tiny {
  /** The admin's server hook. Compose with your own hooks using `sequence()`. */
  handle: Handle;
}

const noop: Handle = ({ event, resolve }) => {
  return resolve(event);
};

/**
 * Sets up the admin's server side: opens the database and runs pending migrations.
 * Call it in `src/hooks.server.ts`:
 *
 *   const tiny = await createTiny();
 *   export const handle = tiny.handle; // or sequence(tiny.handle, …)
 */
export async function createTiny(): Promise<Tiny> {
  await createTinyServer({
    // The app's root in dev (Vite's root), wherever `node build` runs in production
    directory: path.resolve('.local'),
    migrations,
  });

  return {
    handle: noop,
  };
}
