import type { LoggingOption } from '@ampatspell/tiny-server';
import type { OnError } from '@ampatspell/tiny-server/errors';
import type { EmailDefinition } from './emails';
import type { EventsDefinition } from './events/define';
import type { RolesDefinition } from './roles';
import type { ThumbnailsDefinition } from './thumbnails';
import type { ValidateFunction } from './validate';

/** What the app's `src/tiny/config.ts` sets, each optional. */
export type TinyConfig = {
  /** Users' roles besides the default ones: `defineRoles()` from `@ampatspell/tiny/roles`. */
  roles?: RolesDefinition;
  /** The events the server pushes, besides tiny's own: `defineEvents()` from `@ampatspell/tiny/events/define`. */
  events?: EventsDefinition<object>;
  /** The thumbnails made of each image uploaded: `defineThumbnails()` from `@ampatspell/tiny/thumbnails`. */
  thumbnails?: ThumbnailsDefinition;
  /** Who may see which pages: `defineValidate()` from `@ampatspell/tiny/validate`. */
  validate?: ValidateFunction;
  /**
   * The app's emails, by name: `defineEmails()` from `@ampatspell/tiny/emails`. Server only: in the browser, the
   * plugin loads their components as empty ones.
   */
  emails?: Record<string, EmailDefinition>;
  /**
   * Called with each error tiny or the app catches and carries on from, once it's logged, on the server and in the
   * browser: to report it, such as with `reportToSentry()` from `@ampatspell/tiny-sentry`.
   */
  onError?: OnError;
  /**
   * Logs the server's operations as they happen, for development: `true` for the database's queries and the files'
   * operations, or `{ database, files }` for some. @default false
   */
  logging?: LoggingOption;
};

/**
 * The app's roles, events, thumbnails, who may see which pages, emails and `onError`: the default export of
 * `src/tiny/config.ts`, which the backend loads on the server and in the browser both, so it may not hold secrets.
 *
 *   export default defineTiny({
 *     roles: defineRoles(['editor']),
 *     events: defineEvents<{ 'order-paid': { id: string } }>({ anonymous: true }),
 *     thumbnails: defineThumbnails({ types: { '400x400': inside(400, 400) }, preview: '400x400' }),
 *     validate: defineValidate(({ path }) => { path('/_admin', { roles: ['admin'] }); }),
 *     emails: defineEmails(() => ({ welcome: email({ component: Welcome, sample: { name: 'Zeeba' } }) })),
 *     onError: reportToSentry({ dsn: SENTRY_DSN }),
 *     logging: dev,
 *   });
 *
 * `tiny generate bootstrap` sets it up, and registers it, so `Tiny.Role`, `Tiny.Events`, `Tiny.Thumbnail` and
 * `Tiny.Emails` have what it defines. What it leaves out is the default: users have the default roles, only signed-in
 * users get events, no thumbnails are made, `/_admin` is for admins, there are no emails, errors are only logged, and
 * the server's operations aren't.
 */
export const defineTiny = <C extends TinyConfig>(config: C) => {
  return config;
};
