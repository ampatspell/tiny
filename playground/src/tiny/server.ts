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
import { type OnSignedUp } from '@ampatspell/tiny/server';
import { emails, renderEmail } from '@ampatspell/tiny/server/emails';

/** Renders the welcome email for whoever signs up, and logs it: nothing sends emails yet. */
export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  const { subject } = await renderEmail(emails.welcome.component, { name: user.email, url });
  console.log(`[playground] ${user.email} signed up: welcome email "${subject}"`);
};
