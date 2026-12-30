import { createId } from '../id.js';
import type { JobStatus } from '../jobs/index.js';
import { createLog, formatDuration, paint } from '../log.js';
import type { UsersService } from '../users/index.js';

/** An event's data, by its type: an app's events, each with the data sent with it. */
export type EventsMap = Record<string, unknown>;

/** The events the server sends by itself. */
export type ServerEvents = {
  /**
   * Sent to a user once they are changed (`updateUser`) or deleted (`deleteUser`), then their connections are closed:
   * they connect again as they are now.
   */
  'user-did-change': { id: string };
  /**
   * Sent to admins once a background job starts, reports how it's doing, is asked to stop, ends or is deleted: without a
   * `status` once it's deleted. While a job reports, that's once a second at most. Not as the app starts or shuts down,
   * nor for the jobs it deletes by itself, `done` for a week.
   */
  'job-did-change': { id: string; name: string; status?: JobStatus };
};

/** Who a stream is for: a signed-in user, or no one (an anonymous visitor, who only gets `broadcast`s). */
export type ConnectOptions<R extends string = string> = {
  /** The signed-in user's id. */
  userId?: string;
  /** The signed-in user's role, as it is now. */
  role?: R;
  /** The id of the session they're signed in with. */
  sessionId?: string;
  /** Closes the stream when it aborts, such as the request's `signal`. */
  signal?: AbortSignal;
};

export type EventsOptions = {
  /**
   * Logs each event sent: its type, who it's for and how many connections it was sent to. Not its data, which may be
   * private. @default false
   */
  logging?: boolean;
};

/** How often a connection is sent a comment, so proxies don't close it as idle. */
const PING_SECONDS = 25;

/** How long a browser waits before connecting again, once a stream ends. */
const RETRY_MILLISECONDS = 3000;

type Connection = {
  id: string;
  userId: string | undefined;
  role: string | undefined;
  sessionId: string | undefined;
  send: (text: string) => void;
  close: () => void;
};

/**
 * An event as Server-Sent Events: one message, its type in its data, so a browser gets every type with one listener.
 * JSON has no line breaks of its own, so it is one `data:` line.
 */
const format = (type: string, data: unknown) => {
  return `data: ${JSON.stringify({ type, data })}\n\n`;
};

/** The events service. `E`: the app's events, by type; `R`: its roles. */
export type EventsService<E extends object = EventsMap, R extends string = string> = {
  /**
   * A new connection, for `options.userId` if given: a Server-Sent Events stream to respond with
   * (`content-type: text/event-stream`). It ends when it is cancelled, `options.signal` aborts, its user is changed
   * or deleted, or the service is stopped.
   */
  connect: (options?: ConnectOptions<R>) => ReadableStream<Uint8Array>;
  /** Sends an event to each connection of the user `userId`. */
  send: <K extends keyof E & string>(userId: string, type: K, data: E[K]) => void;
  /** Sends an event to each connection of a user whose role is `role`, such as all admins. */
  sendToRole: <K extends keyof E & string>(role: R, type: K, data: E[K]) => void;
  /** Sends an event to each connection, anonymous ones included. */
  broadcast: <K extends keyof E & string>(type: K, data: E[K]) => void;
  /** Closes each connection of the user `userId`: their browser connects again, as they are now. */
  disconnect: (userId: string) => void;
  /** Closes each connection made with the session `sessionId`: for when it's signed out of. */
  disconnectSession: (sessionId: string) => void;
  /**
   * Closes all connections, and any made from now on at once: for shutting down, which open ones would hold up. The
   * browsers connect again by themselves, to the process that starts next.
   */
  stop: () => void;
};

/**
 * The events service: pushes events to the browsers connected to it, as Server-Sent Events. Its connections are kept
 * in this process, so it only reaches the browsers connected to it. `E`: the app's events, by type; `R`: its roles.
 */
export const createEvents = <E extends object = EventsMap, R extends string = string>(
  users: Pick<UsersService, 'onDidChange'>,
  options: EventsOptions = {},
): EventsService<E, R> => {
  const log = createLog('events', 'yellow', options.logging ?? false);
  const connections = new Set<Connection>();
  let isStopped = false;

  /** Sends an event to the connections `filter` picks: `to` says whose they are, for the log. */
  const sendTo = (filter: (connection: Connection) => boolean, to: string, type: string, data: unknown) => {
    const started = performance.now();
    const text = format(type, data);
    let count = 0;
    for (const connection of connections) {
      if (filter(connection)) {
        connection.send(text);
        count++;
      }
    }
    const duration = formatDuration(performance.now() - started);
    log(`${duration}   ${paint('bold', type)} → ${to} ${paint('dim', `(${count} connection(s))`)}`);
  };

  const connect = (options: ConnectOptions<R> = {}) => {
    const { userId, role, sessionId, signal } = options;
    const encoder = new TextEncoder();
    let connection: Connection | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;

    const abort = () => {
      connection?.close();
    };

    const remove = () => {
      if (connection && connections.delete(connection)) {
        clearInterval(ping);
        signal?.removeEventListener('abort', abort);
      }
    };

    return new ReadableStream<Uint8Array>({
      start: (controller) => {
        if (isStopped || signal?.aborted) {
          controller.close();
          return;
        }

        const send = (text: string) => {
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            // Closed, or cancelled by the browser: `cancel` removes it
          }
        };

        const close = () => {
          remove();
          try {
            controller.close();
          } catch {
            // Already closed
          }
        };

        connection = { id: createId(), userId, role, sessionId, send, close };
        connections.add(connection);
        signal?.addEventListener('abort', abort);
        ping = setInterval(() => send(': ping\n\n'), PING_SECONDS * 1000);
        ping.unref();
        // Sent at once, so the browser sees the stream open
        send(`retry: ${RETRY_MILLISECONDS}\n\n`);
      },
      cancel: () => {
        remove();
      },
    });
  };

  const send = <K extends keyof E & string>(userId: string, type: K, data: E[K]) => {
    sendTo((connection) => connection.userId === userId, `user ${userId}`, type, data);
  };

  const sendToRole = <K extends keyof E & string>(role: R, type: K, data: E[K]) => {
    sendTo((connection) => connection.role === role, `role ${role}`, type, data);
  };

  const broadcast = <K extends keyof E & string>(type: K, data: E[K]) => {
    sendTo(() => true, 'everyone', type, data);
  };

  const disconnect = (userId: string) => {
    for (const connection of [...connections]) {
      if (connection.userId === userId) {
        connection.close();
      }
    }
  };

  const disconnectSession = (sessionId: string) => {
    for (const connection of [...connections]) {
      if (connection.sessionId === sessionId) {
        connection.close();
      }
    }
  };

  const stop = () => {
    isStopped = true;
    for (const connection of [...connections]) {
      connection.close();
    }
  };

  // Their id or role may have changed: they connect again, as they are now
  users.onDidChange((id) => {
    const data: ServerEvents['user-did-change'] = { id };
    sendTo((connection) => connection.userId === id, `user ${id}`, 'user-did-change', data);
    disconnect(id);
  });

  return {
    connect,
    send,
    sendToRole,
    broadcast,
    disconnect,
    disconnectSession,
    stop,
  };
};
