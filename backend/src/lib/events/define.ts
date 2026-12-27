import type { ServerEvents } from '@ampatspell/tiny-server';

/** The events tiny sends by itself, by type, each with its data. */
export type TinyEvents = ServerEvents & {
  /** Broadcast once an editor saved, so the app's other tabs and devices refresh: from the tab `tab`, which doesn't. */
  'did-save': { tab: string };
  /** Sent to admins once someone signed up themselves: tiny does nothing with it, for the app to listen for. */
  'user-did-sign-up': { id: string; email: string };
};

/** What the app's `src/tiny/events.ts` sets. */
export type EventsOptions = {
  /** Whether visitors who aren't signed in connect too, and get the events broadcast to everyone. @default false */
  anonymous?: boolean;
};

/** The app's events, as `defineEvents()` returns them. */
export type EventsDefinition<E extends object = Record<never, never>> = {
  /** Whether visitors who aren't signed in connect too. */
  anonymous: boolean;
  /** Never set: it carries the app's events' types, for `Tiny.Events`. */
  types: E | undefined;
};

/**
 * The events the server pushes to the app's browsers, besides tiny's own (`TinyEvents`): the default export of
 * `src/tiny/events.ts`. Its type argument is the app's events, by type, each with its data:
 *
 *   export default defineEvents<{ 'order-paid': { id: string } }>(() => ({ anonymous: true }));
 *
 * `tiny generate bootstrap` sets it up, and registers its events, so `Tiny.Events` has them. Without it, only signed-in
 * users connect, and any type is allowed.
 */
export const defineEvents = <E extends object = Record<never, never>>(
  cb: () => EventsOptions = () => ({}),
): EventsDefinition<E> => {
  const { anonymous = false } = cb();
  return {
    anonymous,
    types: undefined,
  };
};
