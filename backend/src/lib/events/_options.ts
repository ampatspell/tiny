import { events } from 'virtual:tiny/config';

/** Whether visitors who aren't signed in connect to the events too: `anonymous` of the events in the app's `src/tiny/config.ts`. */
export const isAnonymousAllowed = events?.anonymous ?? false;
