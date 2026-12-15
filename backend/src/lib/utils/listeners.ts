import { report } from '#lib/client/_client.js';

/** Listeners by type: each called with what is emitted for its type. Not reactive state, so plain `Map` and `Set`. */
export const createListeners = <T>() => {
  const byType = new Map<string, Set<(value: T) => void>>();

  /** Calls `listener` with each value emitted for `type`. Returns a function that stops calling it. */
  const on = (type: string, listener: (value: T) => void) => {
    let listeners = byType.get(type);
    if (!listeners) {
      listeners = new Set();
      byType.set(type, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  /** Calls each listener for `type` with `value`; one that throws is logged, and the others are still called. */
  const emit = (type: string, value: T) => {
    for (const listener of byType.get(type) ?? []) {
      try {
        listener(value);
      } catch (err) {
        report({ message: `A listener for "${type}" failed`, error: err, context: { type } });
      }
    }
  };

  return { on, emit };
};
