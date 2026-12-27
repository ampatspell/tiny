import { browser } from '$app/env';
import { on } from 'svelte/events';
import { createSubscriber } from 'svelte/reactivity';
import * as v from 'valibot';
import { Model } from './options.svelte.js';

/**
 * A JSON value in localStorage under `key`, validated with `schema`,
 * or `fallback` while there is none, it is unreadable or it does not pass the schema.
 * Reading `current` in an effect or a derived also follows changes from the app's other tabs.
 */
class LocalStorage<T> extends Model {
  protected readonly meta = { name: 'LocalStorage', serialized: ['key'] };

  readonly key: string;
  private readonly schema: v.GenericSchema<unknown, T>;
  private readonly fallback: T;
  private readonly subscribe: () => void;

  // Sets from this tab, which the `storage` event is not fired for
  private version = $state(0);

  // The last string read and its parsed value, so each read does not parse again
  private raw: string | null = null;
  private value: T;

  constructor(key: string, schema: v.GenericSchema<unknown, T>, fallback: T) {
    super();
    this.key = key;
    this.schema = schema;
    this.fallback = fallback;
    this.value = fallback;
    this.subscribe = createSubscriber((update) => {
      return on(window, 'storage', (e) => {
        // A null key is localStorage.clear()
        if (e.storageArea === localStorage && (e.key === key || e.key === null)) {
          update();
        }
      });
    });
  }

  get current(): T {
    if (!browser) {
      return this.fallback;
    }
    this.subscribe();
    void this.version;
    const raw = localStorage.getItem(this.key);
    if (raw !== this.raw) {
      this.raw = raw;
      this.value = this.parse(raw);
    }
    return this.value;
  }

  set current(value: T) {
    if (!browser) {
      return;
    }
    localStorage.setItem(this.key, JSON.stringify(value));
    this.version++;
  }

  readonly remove = () => {
    if (!browser) {
      return;
    }
    localStorage.removeItem(this.key);
    this.version++;
  };

  private parse(raw: string | null): T {
    if (raw === null) {
      return this.fallback;
    }
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return this.fallback;
    }
    const result = v.safeParse(this.schema, json);
    if (result.success) {
      return result.output;
    }
    return this.fallback;
  }
}

/** See `LocalStorage`. */
export const createLocalStorage = <T>(key: string, schema: v.GenericSchema<unknown, T>, fallback: T) => {
  return new LocalStorage(key, schema, fallback);
};
