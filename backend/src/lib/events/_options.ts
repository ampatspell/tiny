import { events } from 'virtual:tiny/events';

/** Whether visitors who aren't signed in connect to the events too: `anonymous` of the app's `src/tiny/events.ts`. */
export const isAnonymousAllowed = events?.anonymous ?? false;
