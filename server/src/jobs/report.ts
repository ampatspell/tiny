// What a job says as it runs, by `report()`: saved now and then, however often it's called.
import type { Json } from './define.js';

/** How long there is between two saves, at least. */
const SAVE_EVERY_MS = 1000;

/**
 * A job's `report()`, which gives `save` the latest as JSON: at once if there was none for a second, or else once that's
 * up. `end()` is for once the job has ended: it saves what's left, and resolves once all is saved. What's reported from
 * then on is ignored. `save` handles its own errors.
 */
export const createReporter = (save: (json: string) => Promise<void>) => {
  let isEnded = false;
  /** The latest, until it's being saved. */
  let unsaved: string | undefined;
  /** Runs for as long as the next one has to wait. */
  let timer: NodeJS.Timeout | undefined;
  let saved = Promise.resolve();

  const saveLatest = () => {
    const json = unsaved;
    if (json === undefined) {
      return;
    }
    unsaved = undefined;
    saved = saved.then(() => save(json));
  };

  const saveAndWait = () => {
    timer = undefined;
    if (unsaved === undefined) {
      return;
    }
    saveLatest();
    timer = setTimeout(saveAndWait, SAVE_EVERY_MS).unref();
  };

  const report = (value: Json) => {
    if (isEnded) {
      return;
    }
    // At once, as what it's given can be changed after
    unsaved = JSON.stringify(value);
    if (timer === undefined) {
      saveAndWait();
    }
  };

  const end = async () => {
    isEnded = true;
    clearTimeout(timer);
    saveLatest();
    await saved;
  };

  return { report, end };
};
