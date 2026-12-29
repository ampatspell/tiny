import { browser } from '$app/env';
import { parseCookie } from 'cookie';
import { createContext } from 'svelte';
import { COLOR_SCHEME_COOKIE, parseColorScheme, type PickedColorScheme } from './_color-scheme';
import { report } from './_report';
import { onlyScheme } from './_theme';
import { pickColorScheme } from './color-scheme.remote';
import { getBroadcastChannel } from './events/broadcast.js';
import { OptionsModel } from './utils/models.js';
import type { OptionsInput } from './utils/options.js';

type ColorSchemeOptions = {
  /** What's picked, on the server: `await getPickedColorScheme()`. The browser reads the cookie itself. */
  picked: PickedColorScheme | undefined;
};

const readPicked = () => {
  return parseColorScheme(parseCookie(document.cookie)[COLOR_SCHEME_COOKIE]);
};

/**
 * Whether the admin is light or dark, or as the system is: picked in the dashboard, and kept in this browser, in a cookie,
 * so that the server renders with it too. Or always the only one the app's theme has.
 */
class ColorScheme extends OptionsModel<ColorSchemeOptions> {
  /** What's picked, in the browser. */
  private picked = $state(browser ? readPicked() : undefined);

  /** Whether there's nothing to pick, as the app's theme is only light, or only dark. */
  readonly isFixed = onlyScheme !== undefined;

  /** What's picked, in this tab or another, or the only one there is. */
  readonly current = $derived(onlyScheme ?? this.picked ?? this.opts.picked ?? 'system');

  constructor(opts: OptionsInput<ColorSchemeOptions>) {
    super(opts);
    $effect(() => {
      return getBroadcastChannel().on('color-scheme-did-change', () => {
        this.picked = readPicked();
      });
    });
  }

  /** Picks one: shows it at once, then keeps it, and tells the app's other tabs. */
  readonly pick = async (picked: PickedColorScheme) => {
    this.picked = picked;
    try {
      await pickColorScheme(picked);
      getBroadcastChannel().post({ type: 'color-scheme-did-change' });
    } catch (error) {
      // It shows until the page is loaded again
      report({ message: 'Keeping the picked color scheme failed', error });
    }
  };
}

const [get, set] = createContext<ColorScheme>();

/** The color scheme, of the admin and of the app's pages in `tiny.svelte`. */
export const useColorScheme = () => {
  return get();
};

/** Sets the color scheme for the whole app, in `hello.svelte`. */
export const setColorScheme = (opts: OptionsInput<ColorSchemeOptions>) => {
  return set(new ColorScheme(opts));
};
