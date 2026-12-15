import { browser } from '$app/env';
import { getCurrentUser } from '#lib/auth/auth.remote.js';
import { report } from '#lib/client/_client.js';
import { createListeners } from '#lib/utils/listeners.js';

/** A message to or from the app's other tabs: its type, and what goes with it. */
export type BroadcastMessage = { type: string; [key: string]: unknown };

const createBroadcastChannel = () => {
  const listeners = createListeners<BroadcastMessage>();

  // Nothing to tell during server-side rendering, and a channel there would never be closed
  const channel = browser ? new BroadcastChannel('tiny') : undefined;

  channel?.addEventListener('message', (e) => {
    try {
      const message = JSON.parse(e.data) as BroadcastMessage;
      listeners.emit(message.type, message);
    } catch (err) {
      report({ message: 'Handling a message from another tab failed', error: err });
    }
  });

  const post = (message: BroadcastMessage) => {
    channel?.postMessage(JSON.stringify(message));
  };

  const on = (type: string, listener: (message: BroadcastMessage) => void) => {
    if (!channel) {
      return () => {};
    }
    return listeners.on(type, listener);
  };

  const notifyTokenDidChange = () => {
    post({ type: 'token-did-change' });
  };

  on('token-did-change', () => {
    void getCurrentUser().refresh();
  });

  return {
    /** Sends `message` to the app's other tabs, not this one. */
    post,
    /** Calls `listener` with each message of `type` from the app's other tabs. Returns a function that stops calling it. */
    on,
    /** Tells the app's other tabs the token changed (signed in, out, or renewed), so they refresh who is signed in. */
    notifyTokenDidChange,
  };
};

export type BroadcastChannel = ReturnType<typeof createBroadcastChannel>;

let channel: BroadcastChannel | undefined;

/** The app's broadcast channel, to and from its other tabs: one for the whole app, frontend and backend, kept open. */
export const useBroadcastChannel = () => {
  channel ??= createBroadcastChannel();
  return channel;
};
