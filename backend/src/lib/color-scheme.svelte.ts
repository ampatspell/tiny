import * as v from 'valibot';
import { schemes } from 'virtual:tiny/theme';
import { createLocalStorage } from './utils/local-storage.svelte.js';
import { Model } from './utils/models.js';

const StoredSchema = v.picklist(['system', 'light', 'dark']);

/** Whether the admin is light or dark, or as the system is: picked in the dashboard, and kept in this browser. */
class ColorScheme extends Model {
  private readonly storage = createLocalStorage('tiny:backend:color-scheme', StoredSchema, 'system');

  /** Whether there's one to pick: not with a theme for only light, or only dark. */
  readonly isSwitchable = schemes.length > 1;

  /** What's picked, in this tab or another. */
  get current() {
    return this.storage.current;
  }

  set current(value) {
    this.storage.current = value;
  }

  /** What the admin is: what's picked, or the only one there is. `tiny.scss` has a class for light, and for dark. */
  get effective() {
    return this.isSwitchable ? this.current : schemes[0]!;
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
