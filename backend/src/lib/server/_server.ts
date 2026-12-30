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

/**
 * Who `sendEmail()` really sends to in development: addresses, `me@mycompany.com`, or all of a domain's,
 * `@test.mycompany.com`. Export it as `devEmails` from the app's `src/tiny/server.ts`. The emails to anyone else are
 * logged there, and all of them without it. Production sends to everyone. One that's `undefined` or empty, such as a
 * variable that isn't set, is as if it weren't there.
 */
export type DevEmails = readonly (string | undefined)[];

/** The hooks the backend calls, those `src/tiny/server.ts` exports, and what it reads there. */
type Hooks = {
  onSignedUp?: OnSignedUp;
  deliverEmail?: DeliverEmail;
  devEmails?: DevEmails;
};

/** The hooks the app's `src/tiny/server.ts` exports: read as it's called, as that file imports the backend too. */
export const getHooks = () => {
  return getModule() as Hooks;
};

/** Whether `value` is an address, or a domain with its `@`. */
const isAddressOrDomain = (value: unknown) => {
  return typeof value === 'string' && /@[^\s@]+$/.test(value.trim());
};

/** Throws if the `devEmails` that `src/tiny/server.ts` exports has anything but addresses and domains. */
const assertDevEmails = (devEmails: unknown) => {
  if (devEmails === undefined) {
    return;
  }
  const isValid = Array.isArray(devEmails) && devEmails.every((value) => !value || isAddressOrDomain(value));
  if (!isValid) {
    throw new Error(
      "[tiny] devEmails in src/tiny/server.ts has to be a list of addresses, 'me@mycompany.com', " +
        `or domains, '@mycompany.com', not ${JSON.stringify(devEmails)}`,
    );
  }
};

/**
 * Throws if a hook `src/tiny/server.ts` exports isn't a function, or its `devEmails` aren't addresses: called as
 * `getTiny()` starts, once it's loaded.
 */
export const assertServerHooks = () => {
  const module = getModule();
  assertHooks('server.ts', module, ['onSignedUp', 'deliverEmail'] satisfies (keyof Hooks)[]);
  assertDevEmails(module.devEmails);
};
