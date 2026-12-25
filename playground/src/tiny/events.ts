import { defineEvents } from '@ampatspell/tiny/events/define';

type Events = {
  /** A field of the message changed in its editor, not saved yet: only to show the change live in the frontend. */
  'did-update-field': {
    key: 'message:label' | 'message:text-color';
    value: string;
  };
};

// The events the server pushes to the app's browsers, besides tiny's own. Name the app's own, each with its data, as
// the type argument: `defineEvents<{ 'order-paid': { id: string } }>(…)`. Send one with `getEvents()` from
// `@ampatspell/tiny/server`; listen for it with `useEvent()` from `@ampatspell/tiny/events/events.svelte`.
export default defineEvents<Events>(() => ({
  // Whether visitors who aren't signed in connect too, and get the events sent to everyone
  anonymous: true,
}));
