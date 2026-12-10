import { refreshAll } from '$app/navigation';
import { getCurrentUser } from './auth/auth.remote';

const createBroadcastChannel = () => {
  if (typeof window === 'undefined') {
    // Nothing to tell during server-side rendering, and a channel there would never be closed
    return { notifyDidSave: () => {}, notifyTokenDidChange: () => {} };
  }

  const channel = new BroadcastChannel('tiny');

  channel.addEventListener('message', (e) => {
    try {
      const data = e.data;
      const json = JSON.parse(data);
      if (json.type === 'did-save') {
        void refreshAll();
      } else if (json.type === 'token-did-change') {
        void getCurrentUser().reconnect();
      }
    } catch (err) {
      console.error(err);
    }
  });

  const post = (opts: Record<string, unknown>) => {
    channel.postMessage(JSON.stringify(opts));
  };

  const notifyDidSave = () => {
    post({ type: 'did-save' });
  };

  const notifyTokenDidChange = () => {
    post({ type: 'token-did-change' });
  };

  return {
    notifyDidSave,
    notifyTokenDidChange,
  };
};

export type BroadcastChannel = ReturnType<typeof createBroadcastChannel>;

let channel: BroadcastChannel | undefined;

/** The app's broadcast channel, to and from its other tabs: one for the whole app, frontend and backend, kept open. */
export const useBroadcastChannel = (): BroadcastChannel => {
  channel ??= createBroadcastChannel();
  return channel;
};
