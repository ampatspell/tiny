// Throws if imported on the client
import '$app/server';
import type { RequestEvent } from '@sveltejs/kit';
import { getServer as getModule } from 'virtual:tiny/server';
import { assertHooks } from '../_hooks';
import type { OutgoingEmail } from './emails';
import type { User } from './index';
// `Tiny.Server`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/**
 * The app's `src/tiny/server.ts`, all its exports, or none: for server code only. Call it inside a function, not at a
 * module's top level, where that file may not have loaded yet.
 */
// Typed explicitly: an inferred type would be fixed to an app's without a `server.ts` when the package is built
export const getServer = (): Tiny.Server => {
  return getModule() as Tiny.Server;
};

/** What `onSignedUp` in the app's `src/tiny/server.ts` is given. */
export type SignedUp = {
  /** The user who signed up, signed in. */
  user: User;
  /** The request they signed up with: its `url` for links back to the app. */
  event: RequestEvent;
};

/**
 * Called once a user has signed up themselves, and is signed in: export it as `onSignedUp` from the app's
 * `src/tiny/server.ts`. Signing up waits for it; if it throws, the error is logged and the user is signed up anyway.
 */
export type OnSignedUp = (signedUp: SignedUp) => void | Promise<void>;

/**
 * Delivers an email `sendEmail()` rendered, such as with Resend: export it as `deliverEmail` from the app's
 * `src/tiny/server.ts`. `sendEmail()` waits for it, and rejects if it throws.
 */
export type DeliverEmail = (email: OutgoingEmail) => void | Promise<void>;

/** The hooks the backend calls, those `src/tiny/server.ts` exports. */
type Hooks = {
  onSignedUp?: OnSignedUp;
  deliverEmail?: DeliverEmail;
};

/** The hooks the app's `src/tiny/server.ts` exports: read as it's called, as that file imports the backend too. */
export const getHooks = () => {
  return getModule() as Hooks;
};

/** Throws if a hook `src/tiny/server.ts` exports isn't a function: called as `createTiny()` starts, once it's loaded. */
export const assertServerHooks = () => {
  assertHooks('server.ts', getModule(), ['onSignedUp', 'deliverEmail'] satisfies (keyof Hooks)[]);
};
