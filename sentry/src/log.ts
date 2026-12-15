import type { getClient } from '@sentry/browser';

/** The SDK's client, once it's set up: `@sentry/node`'s is one too. */
type Client = ReturnType<typeof getClient>;

/** Where `client` sends its events, `host/project`; `undefined` if its DSN isn't valid, and it sends none. */
export const getTarget = (client: Client) => {
  const dsn = client?.getDsn();
  if (!dsn) {
    return undefined;
  }
  const port = dsn.port ? `:${dsn.port}` : '';
  return `${dsn.host}${port}/${dsn.projectId}`;
};

/** What each line logged begins with: in the browser as it is, on the server in color. */
export const PREFIX = ['[tiny]', 'sentry'] as const;

type LogDeliveryOptions = {
  /** Whether to log the events that were taken too. */
  isVerbose: boolean;
  /** What each line begins with. @default '[tiny] sentry' */
  prefix?: string;
};

/**
 * Logs each event the server `client` sends to didn't take, with its status, or that it didn't answer: the SDK itself
 * says nothing. With `isVerbose`, those it took too.
 */
export const logDelivery = (client: Client, { isVerbose, prefix = PREFIX.join(' ') }: LogDeliveryOptions) => {
  const target = getTarget(client);
  // Without a valid DSN nothing is sent, though the SDK says it was
  if (!target) {
    return;
  }
  client?.on('afterSendEvent', ({ event_id: id }, { statusCode }) => {
    if (statusCode === undefined) {
      console.error(`${prefix} couldn't report error ${id} to ${target}: no response`);
    } else if (statusCode < 200 || statusCode >= 300) {
      console.error(`${prefix} couldn't report error ${id} to ${target}: it responded with ${statusCode}`);
    } else if (isVerbose) {
      console.log(`${prefix} reported error ${id} to ${target}`);
    }
  });
};
