import { goto } from '$app/navigation';
import { page } from '$app/state';
import { Model, type OptionsInput } from '#lib/utils/options.svelte.js';
import type { ValidateFunction, ValidateResolution } from '#lib/validate.js';
import { createContext, untrack } from 'svelte';
import { SvelteURL } from 'svelte/reactivity';
import type { CurrentUser } from '../auth.remote';
import { isRoleChangedBody } from '../index';
import { renewToken } from '../renewal';

/** What the guard shows: the page, or what it shows instead of it. */
export type GuardResolution = ValidateResolution | 'renewing' | 'renewal-failed';

export type GuardOptions = {
  /** Who is signed in: `await getCurrentUser()`, which only a component can await. */
  current: CurrentUser;
  /** Who may see which pages; anyone, if left out. */
  validate: ValidateFunction | undefined;
};

/**
 * Who may see the page, for the signed-in user, and the renewals that keep their token in step with their role.
 * Created by the guard's component, during its initialisation: it runs effects. For what the guard renders, with
 * `useGuard()`.
 */
export class Guard extends Model<GuardOptions> {
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  readonly user = $derived(this.opts.current.user);

  /** Whether the token was made with another role than the user's now. */
  readonly isRoleChanged = $derived(this.opts.current.isRoleChanged);

  /**
   * Whether a query was rejected because the user's role changed while the page was open (`getCurrentUser` is as it
   * was then). Commands renew theirs themselves (`withRenewal`).
   */
  readonly isRoleChangedError = $derived(page.status === 401 && isRoleChangedBody(page.error));

  /**
   * Whether renewing the token rejected (network, server), for either: shown, with `retryRenewal`, instead of waiting
   * on it for good.
   */
  isRenewalFailed = $state(false);

  /**
   * Whether the token is being renewed for `isRoleChangedError`. Only until it is: the error stays the page's until the
   * page is loaded again, which may not replace it (a navigation that fails, or is left for another).
   */
  private isRenewingForError = $state(false);

  /** Who it is signed in as, to tell when that changes. */
  private readonly signedIn = $derived(this.user ? `${this.user.id}:${this.user.role}` : undefined);

  /** Whether anyone may see the page, signed in or not. */
  private readonly isOpen = $derived.by(() => {
    const { validate } = this.opts;
    return !validate || validate({ url: page.url, user: undefined }) === 'allowed';
  });

  readonly resolution = $derived.by((): GuardResolution => {
    // A token being renewed doesn't hold back a page anyone may see: nothing on it is for the user's role. The page's
    // own query rejected for the old role does: renewing replaces its error, as does a failure to renew. Once renewed,
    // the page is for the user's role now, whatever error it still has.
    const isStale = (this.isRoleChanged && !this.isOpen) || this.isRoleChangedError;
    if (this.isRenewalFailed && isStale) {
      return 'renewal-failed';
    }
    if ((this.isRoleChanged && !this.isOpen) || this.isRenewingForError) {
      return 'renewing';
    }
    const { validate } = this.opts;
    if (!validate) {
      return 'allowed';
    }
    return validate({ url: page.url, user: this.user });
  });

  constructor(opts: OptionsInput<GuardOptions>) {
    super(opts);

    // The token was made with another role than the user's now: renew it, which refreshes `getCurrentUser`, before
    // rendering anything that would be rejected for it. Again when retried.
    $effect(() => {
      if (!this.isRoleChanged || this.isRenewalFailed) {
        return;
      }
      // Untracked: calling a command reads and changes its own state, which would run this again, renewing in a loop
      untrack(() => {
        this.renew();
      });
    });

    // A query rejected for the old role: renew the token, and load the page again with it
    $effect(() => {
      if (!this.isRoleChangedError || this.isRenewalFailed) {
        return;
      }
      // Untracked, as above
      untrack(() => {
        this.isRenewingForError = true;
        this.renew(
          () => {
            this.reload();
          },
          () => {
            this.isRenewingForError = false;
          },
        );
      });
    });

    // Someone else signed in, or out, or their role changed (here, in another tab, or by renewing): load the page
    // again for them, so nothing loaded, or rejected, for whoever was signed in before is still shown
    let previous: string | undefined | null = null;
    $effect(() => {
      const next = this.signedIn;
      if (previous !== null && previous !== next) {
        this.reload();
      }
      previous = next;
    });
  }

  /** Renews the token, then `onRenewed` if it did; `isRenewalFailed` if it rejected. `onSettled` after either. */
  private renew(onRenewed?: () => void, onSettled?: () => void) {
    renewToken()
      .then(
        (renewed) => {
          if (renewed) {
            onRenewed?.();
          }
        },
        () => {
          this.isRenewalFailed = true;
        },
      )
      .finally(() => {
        onSettled?.();
      });
  }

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

  /** Renews the token again, after it failed. */
  readonly retryRenewal = () => {
    this.isRenewalFailed = false;
  };
}

const [get, set] = createContext<Guard>();

/** The guard around the app: who may see the page, and its renewals. */
export const useGuard = () => {
  return get();
};

export const setGuard = (opts: OptionsInput<GuardOptions>) => {
  const guard = new Guard(opts);
  return set(guard);
};
