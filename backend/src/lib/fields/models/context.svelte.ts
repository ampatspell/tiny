import { createListeners } from '#lib/utils/listeners.js';
import { Model } from '#lib/utils/models.js';
import type { Any } from '#lib/utils/utils.js';
import type { Fields } from './fields.svelte.ts';

export class FieldsContext extends Model {
  private readonly listeners = createListeners<Fields<Any, Any>>();

  isTouched = $state(false);

  touch() {
    this.isTouched = true;
  }

  untouch() {
    this.isTouched = false;
  }

  /** Calls `listener` with the form's fields each time a save fails for their errors. Returns what stops calling it. */
  onFailed(listener: (fields: Fields<Any, Any>) => void) {
    return this.listeners.on('failed', listener);
  }

  /** Tells the listeners that saving `fields` failed, once they show why. */
  failed(fields: Fields<Any, Any>) {
    this.listeners.emit('failed', fields);
  }
}

export const createFieldsContext = () => {
  return new FieldsContext();
};
