import type { ServerEvents } from '@ampatspell/tiny-server';

/** The events tiny sends by itself, by type, each with its data. */
export type TinyEvents = ServerEvents & {
  /** Broadcast once an editor saved, so the app's other tabs and devices refresh: from the tab `tab`, which doesn't. */
  'did-save': { tab: string };
  /** Sent to admins once someone signed up themselves: tiny does nothing with it, for the app to listen for. */
  'user-did-sign-up': { id: string; email: string };
};

/** What the events in the app's `src/tiny/config.ts` set. */
export type EventsOptions = {
  /** Whether visitors who aren't signed in connect too, and get the events broadcast to everyone. @default false */
  anonymous?: boolean;
};

/**
 * The events the server pushes to the app's browsers, besides tiny's own (`TinyEvents`): `events` of `defineTiny()` in
 * `src/tiny/config.ts`. Its type argument is the app's events, by type, each with its data:
 *
 *   events: defineEvents<{ 'order-paid': { id: string } }>({ anonymous: true }),
 *
 * `Tiny.Events` has them, once `src/tiny/tiny.d.ts` registers the config. Without it, only signed-in users connect, and
 * any type is allowed.
 */
export const defineEvents = <E extends object = Record<never, never>>(options: EventsOptions = {}) => {
  return {
    /** Whether visitors who aren't signed in connect too. */
    anonymous: options.anonymous ?? false,
    /** Never set: it carries the app's events' types, for `Tiny.Events`. */
    types: undefined as E | undefined,
  };
};

/** The app's events, as `defineEvents()` returns them. */
export type EventsDefinition<E extends object = Record<never, never>> = ReturnType<typeof defineEvents<E>>;
