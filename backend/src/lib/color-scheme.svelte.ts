import { browser } from '$app/env';
import { parseCookie } from 'cookie';
import { createContext } from 'svelte';
import { COLOR_SCHEME_COOKIE, parseColorScheme, type PickedColorScheme } from './_color-scheme';
import { report } from './_report';
import { onlyScheme, themes } from './_theme';
import { pickColorScheme } from './color-scheme.remote';
import { getBroadcastChannel } from './events/broadcast.js';
import { prefersDark } from './media-queries.js';
import type { ColorSchemeName } from './theme.js';
import { OptionsModel } from './utils/models.js';
import type { OptionsInput } from './utils/options.js';

export type { PickedColorScheme };

/**
 * What a `ColorScheme` is made from.
 *
 * @internal
 */
export type ColorSchemeOptions = {
  /** What's picked, on the server: `await getPickedColorScheme()`. The browser reads the cookie itself. */
  picked: PickedColorScheme | undefined;
};

const readPicked = () => {
  return parseColorScheme(parseCookie(document.cookie)[COLOR_SCHEME_COOKIE]);
};

/**
 * Whether the admin is light or dark, or as the system is: picked in the dashboard, and kept in this browser, in a cookie,
 * so that the server renders with it too. Or always the only one the app's theme has. Created by `hello.svelte`, with
 * `setColorScheme()`.
 */
export class ColorScheme extends OptionsModel<ColorSchemeOptions> {
  /** What the cookie has, in the browser. */
  private kept = $state(browser ? readPicked() : undefined);

  /** Whether there's nothing to pick, as the app's theme is only light, or only dark. */
  readonly isFixed = onlyScheme !== undefined;

  /** What's picked, in this tab or another: light or dark, or as the system is. Or the only one there is. */
  readonly picked: PickedColorScheme = $derived(onlyScheme ?? this.kept ?? this.opts.picked ?? 'system');

  /**
   * The one that shows, light or dark: what's picked, or the system's, which it follows. On the server that's the theme's
   * `fallback`, as only the browser knows the system's.
   */
  readonly current: ColorSchemeName = $derived.by(() => {
    if (this.picked !== 'system') {
      return this.picked;
    }
    if (!browser) {
      return themes.fallback;
    }
    return prefersDark.current ? 'dark' : 'light';
  });

  constructor(opts: OptionsInput<ColorSchemeOptions>) {
    super(opts);
    $effect(() => {
      return getBroadcastChannel().on('color-scheme-did-change', () => {
        this.kept = readPicked();
      });
    });
  }

  /** Picks one: shows it at once, then keeps it, and tells the app's other tabs. */
  readonly pick = async (picked: PickedColorScheme) => {
    this.kept = picked;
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

/**
 * The color scheme that's picked and the one that shows, and picking one, for a component on any page: the admin and the
 * app's pages in `tiny.svelte` are in it, and others can follow it.
 */
export const useColorScheme = () => {
  return get();
};

/**
 * Sets the color scheme for the whole app, in `hello.svelte`.
 *
 * @internal
 */
export const setColorScheme = (opts: OptionsInput<ColorSchemeOptions>) => {
  return set(new ColorScheme(opts));
};
