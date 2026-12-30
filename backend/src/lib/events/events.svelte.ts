import { createId } from '@ampatspell/tiny-server/id';
import { browser } from '$app/env';
import { refreshAll } from '$app/navigation';
import { resolve } from '$app/paths';
import { untrack } from 'svelte';
import { getCurrentUser, type CurrentUser } from '#lib/auth/auth.remote.js';
import { report } from '#lib/_report.js';
import { Model } from '#lib/utils/models.js';
import { options, type OptionsInput } from '#lib/utils/options.js';
import { getBroadcastChannel } from './broadcast';
import { createListeners } from '#lib/utils/listeners.js';
import { isAnonymousAllowed } from './_options';
import { didSave } from './events.remote';
// `Tiny.Events`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/** An event's type, one of `Tiny.Events`. */
export type EventType = keyof Tiny.Events & string;

/** An event, as the server sends it. */
type Message = { type: string; data: unknown };

/** The lock the app's tabs queue for: the tab that holds it connects, for all of them. */
const LOCK = 'tiny-events';

/** How long the leader first waits to connect again, once the browser gave up (a 204, a 5xx), doubling to `MAX`. */
const RETRY_SECONDS = 5;
/** The longest the leader waits to connect again. */
const MAX_RETRY_SECONDS = 60;

/** Who the connection is for: a signed-in user's id and role, or `undefined` for no one. */
type Identity = { id: string; role: string } | undefined;

/** What `useEventsIdentity` follows. */
type EventsIdentityOptions = {
  /** Who is signed in: `await getCurrentUser()`, `undefined` until it resolves. */
  current: CurrentUser | undefined;
};

/**
 * The events the server pushes to this browser. One tab connects, for all of the app's tabs: the one that holds the
 * `tiny-events` lock, the leader, which passes each event on to the others over the broadcast channel. When it closes,
 * another tab takes the lock and connects.
 */
class Events extends Model {
  /** This tab's id: `did-save`'s `tab`, so the tab that saved doesn't refresh again. */
  readonly tab = createId();

  /** Whether this tab is the one connected, for all of the app's tabs. */
  isLeader = $state(false);

  /** Whether the browser is connected: this tab, or the leader for it. */
  isConnected = $state(false);

  /** Who the connection is for, once `identify` told it; `false` until then. */
  private identity: Identity | false = false;
  private source: EventSource | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private retrySeconds = RETRY_SECONDS;
  private readonly listeners = createListeners<unknown>();
  private readonly channel = getBroadcastChannel();

  constructor() {
    super();
    if (!browser) {
      return;
    }
    // From the leader: an event, and whether it is connected; from another tab: whether it is
    this.channel.on('events:event', (message) => {
      this.dispatch(message.event as Message);
    });
    this.channel.on('events:status', (message) => {
      this.isConnected = message.isConnected === true;
    });
    this.channel.on('events:ask', () => {
      if (this.isLeader) {
        this.setConnected(this.isConnected);
      }
    });
    // The leader, if there is one yet, says whether it is connected
    this.channel.post({ type: 'events:ask' });
    if (navigator.locks) {
      // Held until the tab closes: the callback's promise never settles
      void navigator.locks.request(LOCK, () => {
        this.lead();
        return new Promise(() => {});
      });
    } else {
      // Not on plain HTTP, but `localhost`: each tab connects on its own
      this.lead();
    }
  }

  /**
   * Who is signed in now: the leader connects again if it changed (signed in, out, or their role). The app's tabs share
   * the cookie, so each tells it, and the leader's counts. `useEventsIdentity` calls it.
   */
  readonly identify = (user: Identity) => {
    const identity = user && { id: user.id, role: user.role };
    const current = this.identity;
    if (current !== false && current?.id === identity?.id && current?.role === identity?.role) {
      return;
    }
    this.identity = identity;
    this.reconnect();
  };

  /**
   * Calls `listener` with each event of `type`'s data, in every tab. Returns a function that stops calling it.
   * `useEvent` stops by itself, with the component or effect it is called in.
   */
  readonly on = <K extends EventType>(type: K, listener: (data: Tiny.Events[K]) => void) => {
    if (!browser) {
      return () => {};
    }
    // Each type's listeners are only given its data
    return this.listeners.on(type, listener as (data: unknown) => void);
  };

  /**
   * Sends an event to this browser's tabs, this one included, over the broadcast channel: not to the server, so no
   * other browser or device gets it. Listeners get it as they would one the server sent, connected or not.
   */
  readonly emit = <K extends EventType>(type: K, data: Tiny.Events[K]) => {
    if (!browser) {
      return;
    }
    const message: Message = { type, data };
    this.dispatch(message);
    this.channel.post({ type: 'events:event', event: message });
  };

  private readonly lead = () => {
    this.isLeader = true;
    this.reconnect();
  };

  /** Whether this tab should be connected: it leads, knows who is signed in, and they may connect. */
  private get shouldConnect() {
    if (!this.isLeader || this.identity === false) {
      return false;
    }
    if (this.identity === undefined) {
      return isAnonymousAllowed;
    }
    return true;
  }

  private readonly reconnect = () => {
    if (!this.isLeader) {
      return;
    }
    this.disconnect();
    if (this.shouldConnect) {
      this.connect();
    }
  };

  private readonly connect = () => {
    const source = new EventSource(resolve('/_public/events'));
    this.source = source;
    source.addEventListener('open', () => {
      this.retrySeconds = RETRY_SECONDS;
      this.setConnected(true);
    });
    source.addEventListener('message', (e: MessageEvent<string>) => {
      try {
        const message = JSON.parse(e.data) as Message;
        this.dispatch(message);
        this.channel.post({ type: 'events:event', event: message });
      } catch (err) {
        report({ message: 'Handling an event from the server failed', error: err });
      }
    });
    source.addEventListener('error', () => {
      this.setConnected(false);
      // The browser connects again by itself, but not after a 204, a 5xx or a response that isn't an event stream
      if (source.readyState === EventSource.CLOSED && this.source === source) {
        this.source = undefined;
        this.retryLater();
      }
    });
  };

  private readonly retryLater = () => {
    this.retry = setTimeout(() => {
      this.retry = undefined;
      if (!this.source && this.shouldConnect) {
        this.connect();
      }
    }, this.retrySeconds * 1000);
    this.retrySeconds = Math.min(this.retrySeconds * 2, MAX_RETRY_SECONDS);
  };

  private readonly disconnect = () => {
    clearTimeout(this.retry);
    this.retry = undefined;
    this.retrySeconds = RETRY_SECONDS;
    if (this.source) {
      this.source.close();
      this.source = undefined;
      this.setConnected(false);
    }
  };

  private readonly setConnected = (isConnected: boolean) => {
    this.isConnected = isConnected;
    this.channel.post({ type: 'events:status', isConnected });
  };

  private readonly dispatch = (message: Message) => {
    this.listeners.emit(message.type, message.data);
  };
}

const createEvents = () => {
  return new Events();
};

let events: Events | undefined;

/** The events the server pushes, for the app's every tab: one for the whole app, frontend and backend, kept open. */
const getBrowserEvents = () => {
  if (!events) {
    events = createEvents();
    const { tab } = events;
    // Their role may have changed, or they were deleted
    events.on('user-did-change', () => {
      void getCurrentUser().refresh();
    });
    // The tab that saved has refreshed already
    events.on('did-save', (data) => {
      if (data.tab !== tab) {
        void refreshAll();
      }
    });
  }
  return events;
};

/**
 * Keeps the events in step with the component's options, for as long as it lives: the leader connects again when who is
 * signed in changes. `hello.svelte` calls it.
 *
 * @internal
 */
export const useEventsIdentity = (_opts: OptionsInput<EventsIdentityOptions>) => {
  const opts = options(_opts);
  const events = getBrowserEvents();
  $effect(() => {
    const { current } = opts;
    if (current) {
      events.identify(current.user);
    }
  });
  return events;
};

/**
 * Sends an event to this browser's tabs, this one included: not to the server, so no other browser or device gets it.
 * Listeners get it as they would one the server sent, signed in or not:
 *
 *   emitEvent('did-update-field', { key: 'message:label', value });
 */
export const emitEvent = <K extends EventType>(type: K, data: Tiny.Events[K]) => {
  getBrowserEvents().emit(type, data);
};

/**
 * Calls `listener` with each event of `type`'s data, in every tab, until the function it returns is called. In a
 * component or an effect, `useEvent` stops by itself.
 */
export const onEvent = <K extends EventType>(type: K, listener: (data: Tiny.Events[K]) => void) => {
  return getBrowserEvents().on(type, listener);
};

/**
 * Calls `listener` with each event of `type`'s data, in an `$effect`: until the component it is called in is destroyed,
 * or the effect, such as a resource list's `effect`, it is called in. Anywhere else, `onEvent`.
 */
export const useEvent = <K extends EventType>(type: K, listener: (data: Tiny.Events[K]) => void) => {
  $effect(() => {
    return onEvent(type, listener);
  });
};

/**
 * Calls `listener` each time the browser connects to the events, in an `$effect`: what changed until then, such as while
 * the app restarted, wasn't sent. Not if it's connected already.
 *
 * @internal
 */
export const useEventsConnected = (listener: () => void) => {
  const events = getBrowserEvents();
  let wasConnected = untrack(() => events.isConnected);
  $effect(() => {
    const { isConnected } = events;
    if (isConnected && !wasConnected) {
      untrack(listener);
    }
    wasConnected = isConnected;
  });
};

/**
 * Tells the app's other tabs, the admin's preview included, and other browsers that something was saved, so they refresh.
 * An editor's save, `create` and `destroy` call it already: it's for what else changes data, such as a button of the
 * app's own. Only for who is signed in. It isn't waited for, and doesn't throw: a failure is reported.
 *
 *   await publishPost({ id });
 *   notifyDidSave();
 */
export const notifyDidSave = () => {
  didSave({ tab: getBrowserEvents().tab }).catch((err: unknown) => {
    report({ message: 'Telling other browsers of a save failed', error: err });
  });
};
