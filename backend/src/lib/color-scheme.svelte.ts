import * as v from 'valibot';
import { createLocalStorage } from './utils/local-storage.svelte.js';
import { Model } from './utils/models.js';

const StoredSchema = v.picklist(['system', 'light', 'dark']);

/** Whether the admin is light or dark, or as the system is: picked in the dashboard, and kept in this browser. */
class ColorScheme extends Model {
  private readonly storage = createLocalStorage('tiny:backend:color-scheme', StoredSchema, 'system');

  /** What's picked, in this tab or another. */
  get current() {
    return this.storage.current;
  }

  set current(value) {
    this.storage.current = value;
  }

  /** It as CSS's `color-scheme`, which `light-dark()`, the scrollbars and the browser's own controls follow. */
  get css() {
    return this.current === 'system' ? 'light dark' : this.current;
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
