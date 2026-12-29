// Throws if imported on the client
import '$app/server';
import type { TinyServer } from '@ampatspell/tiny-server';
import { report } from '../_report';

type Server = Pick<TinyServer, 'stop' | 'close'>;

/** How long the requests a replaced server still handles have to end, before its database is closed. */
const CLOSE_AFTER_MS = 10 * 1000;

/** Where the server open now is: not in this module's own state, as a reload in dev makes another of it. */
const KEY = Symbol.for('@ampatspell/tiny/server');
const state = globalThis as { [KEY]?: Server };

/** Keeps `server` as the one open now, for `stopReplaced()` to stop once a reload in dev opens another. */
export const keepOpened = (server: Server) => {
  state[KEY] = server;
};

/**
 * Stops the server that was open before a reload in dev, if there's one, as shutting down does: its event streams, which
 * browsers then connect to the new one, its background jobs and its timers. Its database is closed a while later.
 */
export const stopReplaced = () => {
  const server = state[KEY];
  if (!server) {
    return;
  }
  state[KEY] = undefined;
  server.stop();
  setTimeout(() => {
    server.close().catch((error: unknown) => {
      report({ message: "Closing a replaced server's database failed", error });
    });
  }, CLOSE_AFTER_MS).unref();
};
