import { dev } from '$app/env';
import { SENTRY_DSN } from '$app/env/public';
import { defineTiny } from '@ampatspell/tiny/config';
import { defineEvents } from '@ampatspell/tiny/events/define';
import { defineRoles } from '@ampatspell/tiny/roles';
import { defineEmails, email } from '@ampatspell/tiny/emails';
import { defineThumbnails, inside, lazy } from '@ampatspell/tiny/thumbnails';
import { defineValidate } from '@ampatspell/tiny/validate';
import { reportToSentry } from '@ampatspell/tiny-sentry';
import Welcome from './emails/welcome.svelte';

type Events = {
  'did-update-field': {
    key: 'message:label';
    value: string;
  };
};

// The app's roles, events, thumbnails, who may see which pages, emails, and what it reports the errors it catches with.
// The backend loads it on the server and in the browser, so it may not hold secrets.
export default defineTiny({
  // Users' roles besides the default ones (`visitor`, a new user's, and `admin`)
  roles: defineRoles(['editor']),

  // The events the server pushes to the app's browsers, besides tiny's own. Name the app's own, each with its data, as
  // the type argument: `defineEvents<{ 'order-paid': { id: string } }>(…)`. Send one with `getEvents()` from
  // `@ampatspell/tiny/server`; listen for it with `useEvent()` from `@ampatspell/tiny/events/events.svelte`.
  events: defineEvents<Events>({
    // Whether visitors who aren't signed in connect too, and get the events sent to everyone
    anonymous: true,
  }),

  // The thumbnails made of each image uploaded, and the one a file's `url` is of
  thumbnails: defineThumbnails({
    types: {
      '400x400': inside(400, 400),
      '1024x1024': lazy(inside(1024, 1024)),
      '2048x2048': lazy(inside(2048, 2048)),
    },
    preview: '400x400',
  }),

  // Who may see which pages: each path's roles and its parent's; the deepest path a page is under decides. The
  // backend's, under `/_admin`, are for admins; the app's own are for anyone
  validate: defineValidate(({ path }) => {
    path('/_admin', { roles: ['admin'] }, () => {
      // Its message for editors too
      path('message', { roles: ['editor'] });
    });
  }),

  // The app's emails, by name, for `emails` from `@ampatspell/tiny/server`: each with demo props, its `sample`. Rendered
  // on the server only: in the browser, their components are empty
  emails: defineEmails(() => ({
    welcome: email({
      component: Welcome,
      sample: { name: 'Zeeba', url: 'http://localhost:5173/_admin' },
    }),
  })),

  // Reports the errors tiny and the app catch to `SENTRY_DSN`, declared in `src/env.ts`: Sentry's, or rustrak's.
  // Without it, they're only logged
  onError: reportToSentry({ dsn: SENTRY_DSN, environment: dev ? 'development' : 'production' }),

  // Logs each database query and file operation as it happens
  logging: true,
});
