// What the app's server code shares, such as an API client with its key: `server` from `@ampatspell/tiny/server`,
// typed with these exports. Only server code may import it (remote functions, hooks.server.ts, +server.ts): the
// browser can't load it, so it may hold secrets.
//
//   import { server } from '@ampatspell/tiny/server';
//
// The backend calls the hooks it exports, by name:
//
//   export const onSignedUp: OnSignedUp = async ({ user, event }) => { … };
//
// `@ampatspell/tiny/server` loads this file, so import what it uses at runtime from a subpath, such as
// `@ampatspell/tiny/server/emails`; types (`import type { OnSignedUp }`) from `@ampatspell/tiny/server`.

// Throws if imported on the client
import '$app/server';
