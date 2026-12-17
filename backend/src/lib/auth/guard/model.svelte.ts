import { goto } from '$app/navigation';
import { page } from '$app/state';
import { Model, type OptionsInput } from '#lib/utils/options.svelte.js';
import type { ValidateFunction, ValidateResolution } from '#lib/validate.js';
import { createContext, untrack } from 'svelte';
import { SvelteURL } from 'svelte/reactivity';
import { isRoleChangedBody } from '../index';
import { renewToken } from '../renewal';
import { useCurrentUser } from '../utils.svelte';

/** What the guard shows: the page, or what it shows instead of it. */
export type GuardResolution = ValidateResolution | 'role-changed';

export type GuardOptions = {
  /** Who may see which pages; anyone, if left out. */
  validate: ValidateFunction | undefined;
};

/**
 * Who may see the page, for the signed-in user, and whether their token is out of step with their role: then the guard
 * renews it once, with `renew`. Created by the guard's component, during its initialisation, inside `hello.svelte`, which
 * sets the user with `setCurrentUser()`: it runs effects. For what the guard renders, with `useGuard()`.
 */
export class Guard extends Model<GuardOptions> {
  /** Who is signed in, from `useCurrentUser()`. */
  private readonly account = useCurrentUser();

  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  readonly user = $derived(this.account.current);

  /** Whether the token was made with another role than the user's now. */
  readonly isRoleChanged = $derived(this.account.isRoleChanged);

  /**
   * The page's error that was rejected for the old role, once the token is renewed: it stays the page's until the page
   * is loaded again, which may not replace it (a navigation that fails, or is left for another).
   */
  private renewedError = $state.raw<App.Error | null>(null);

  /**
   * Whether a query was rejected because the user's role changed while the page was open, and the token wasn't renewed
   * since.
   */
  readonly isRoleChangedError = $derived(
    page.status === 401 && isRoleChangedBody(page.error) && page.error !== this.renewedError,
  );

  /** Whether `renew` is renewing the token. */
  isRenewing = $state(false);

  /** Whether `renew` rejected (network, server). */
  isRenewalFailed = $state(false);

  /** Who it is signed in as, to tell when that changes. */
  private readonly signedIn = $derived(this.user ? `${this.user.id}:${this.user.role}` : undefined);

  /** Whether anyone may see the page, signed in or not. */
  private readonly isOpen = $derived.by(() => {
    const { validate } = this.opts;
    return !validate || validate({ url: page.url, user: undefined }) === 'allowed';
  });

  readonly resolution = $derived.by(() => {
    // A token made for another role doesn't hold back a page anyone may see: nothing on it is for the user's role. The
    // page's own query rejected for the old role does. Once renewed, the page is for the user's role now, whatever
    // error it still has.
    if ((this.isRoleChanged && !this.isOpen) || this.isRoleChangedError) {
      return 'role-changed';
    }
    const { validate } = this.opts;
    if (!validate) {
      return 'allowed';
    }
    return validate({ url: page.url, user: this.user });
  });

  constructor(opts: OptionsInput<GuardOptions>) {
    super(opts);

    // Someone else signed in, or out, or their role changed (here, in another tab, or by renewing): load the page
    // again for them, so nothing loaded, or rejected, for whoever was signed in before is still shown
    let previous: string | undefined | null = null;
    $effect(() => {
      // Their token is being renewed: loaded again now, the page would ask with the old one, and an answer to that could
      // replace the renewed one's. Once it's renewed, this runs again
      if (this.resolution === 'role-changed') {
        return;
      }
      const next = this.signedIn;
      if (previous !== null && previous !== next) {
        this.reload();
      }
      previous = next;
    });
  }

  /**
   * Renews the token, for the user's role now, which refreshes `getCurrentUser`, and loads the page again if a query
   * was rejected for the old role. `isRenewalFailed` if it rejected.
   */
  readonly renew = async () => {
    if (this.isRenewing) {
      return;
    }
    const error = this.isRoleChangedError ? page.error : null;
    this.isRenewing = true;
    this.isRenewalFailed = false;
    try {
      await renewToken();
      if (error) {
        this.renewedError = error;
        this.reload();
      }
    } catch {
      this.isRenewalFailed = true;
    } finally {
      this.isRenewing = false;
    }
  };

  /**
   * Loads the page again, from scratch: a navigation to it, which replaces an error it shows, unlike `refreshAll()`.
   * Untracked: for effects.
   */
  private reload() {
    untrack(() => {
      // The current page's own URL, already resolved
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(page.url.href, { replace: true, reset: false, refreshAll: true });
    });
  }

  /**
   * Whether the signed-in user may see the page at `pathname` (an app's or the backend's, resolved): for links to it,
   * such as the backend's navigation.
   */
  readonly canAccess = (pathname: string) => {
    const { validate } = this.opts;
    if (!validate) {
      return true;
    }
    // Never changed: a SvelteURL only for the linter
    const url = new SvelteURL(pathname, page.url.origin);
    return validate({ url, user: this.user }) === 'allowed';
  };
}

const [get, set] = createContext<Guard>();

/** The guard around the app: who may see the page, and renewing their token. */
export const useGuard = () => {
  return get();
};

export const setGuard = (opts: OptionsInput<GuardOptions>) => {
  const guard = new Guard(opts);
  return set(guard);
};
