import * as v from 'valibot';
import { onlyScheme } from './_theme';
import { createLocalStorage } from './utils/local-storage.svelte.js';
import { Model } from './utils/models.js';

const StoredSchema = v.picklist(['system', 'light', 'dark']);

/**
 * Whether the admin is light or dark, or as the system is: picked in the dashboard, and kept in this browser. Or always the
 * only one the app's theme has.
 */
class ColorScheme extends Model {
  private readonly storage = createLocalStorage('tiny:backend:color-scheme', StoredSchema, 'system');

  /** Whether there's nothing to pick, as the app's theme is only light, or only dark. */
  readonly isFixed = onlyScheme !== undefined;

  /** What's picked, in this tab or another, or the only one there is. */
  get current() {
    return onlyScheme ?? this.storage.current;
  }

  set current(value) {
    this.storage.current = value;
  }
}

const createColorScheme = () => {
  return new ColorScheme();
};

const scheme = createColorScheme();

/** The admin's color scheme. */
export const getColorScheme = () => {
  return scheme;
};
