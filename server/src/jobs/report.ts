// What a job says as it runs, by `report()`, and that its steps change: passed on now and then, however often that is.
import type { Json } from './define.js';

/** How long there is between two saves, at least. */
const SAVE_EVERY_MS = 1000;

/**
 * A job's `report()`, and `didChange()`, for once one of its steps has changed, which is saved already. Both have
 * `save` called: at once if it wasn't for a second, or else once that's up, with the latest report as JSON if there's a
 * new one. `end()` is for once the job has ended: it saves the report that's left, and resolves once all is saved. What
 * comes from then on is ignored. `save` handles its own errors.
 */
export const createReporter = (save: (json: string | undefined) => Promise<void>) => {
  let isEnded = false;
  /** Whether there's something to call `save` for. */
  let isChanged = false;
  /** The latest report, until it's being saved. */
  let unsaved: string | undefined;
  /** Runs for as long as the next one has to wait. */
  let timer: NodeJS.Timeout | undefined;
  let saved = Promise.resolve();

  const saveLatest = () => {
    const json = unsaved;
    unsaved = undefined;
    isChanged = false;
    saved = saved.then(() => save(json));
  };

  const saveAndWait = () => {
    timer = undefined;
    if (!isChanged) {
      return;
    }
    saveLatest();
    timer = setTimeout(saveAndWait, SAVE_EVERY_MS).unref();
  };

  const didChange = () => {
    if (isEnded) {
      return;
    }
    isChanged = true;
    if (timer === undefined) {
      saveAndWait();
    }
  };

  const report = (value: Json) => {
    if (isEnded) {
      return;
    }
    // At once, as what it's given can be changed after
    unsaved = JSON.stringify(value);
    didChange();
  };

  const end = async () => {
    isEnded = true;
    clearTimeout(timer);
    // Not for a step alone: that the job has ended is told right after
    if (unsaved !== undefined) {
      saveLatest();
    }
    await saved;
  };

  return { report, didChange, end };
};
