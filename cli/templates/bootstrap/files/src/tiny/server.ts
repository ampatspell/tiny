// What the app's server code shares, such as an API client with its key: `getServer()` from
// `@ampatspell/tiny/server`, typed with these exports. Only server code may import it (remote functions,
// hooks.server.ts, +server.ts): the browser can't load it, so it may hold secrets.
//
//   import { getServer } from '@ampatspell/tiny/server';
//
// The backend calls the hooks it exports, by name: `deliverEmail`, which sends the app's emails, and `onSignedUp`, with
// whoever signs up. `npx tiny generate resend` adds both.
//
// The backend loads this file, and it imports the backend: use what it imports from `@ampatspell/tiny/server` inside
// its functions, never at its top level.

// Throws if imported on the client
import '$app/server';
