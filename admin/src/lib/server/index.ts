import '$app/server'; // throws if imported on the client
import type { Handle } from '@sveltejs/kit/hooks';

export interface Tiny {
  /** The admin's server hook. Compose with your own hooks using `sequence()`. */
  handle: Handle;
}

const noop: Handle = ({ event, resolve }) => {
  return resolve(event);
};

/**
 * Sets up the admin's server side. Call it in `src/hooks.server.ts`:
 *
 *   const tiny = createTiny();
 *   export const handle = tiny.handle; // or sequence(tiny.handle, …)
 */
export function createTiny(): Tiny {
  return {
    handle: noop,
  };
}
