import { createListeners } from '#lib/utils/listeners.js';

export class FieldsContext {
  private readonly listeners = createListeners<void>();

  isTouched = $state(false);

  touch() {
    this.isTouched = true;
  }

  untouch() {
    this.isTouched = false;
  }

  /** Calls `listener` each time a save fails for the fields' errors. Returns a function that stops calling it. */
  onFailed(listener: () => void) {
    return this.listeners.on('failed', listener);
  }

  /** Tells the listeners that a save failed, once the fields show why. */
  failed() {
    this.listeners.emit('failed', undefined);
  }
}
