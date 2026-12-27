import { goto } from '$app/navigation';
import { page } from '$app/state';
import { OptionsModel } from '#lib/utils/models.js';
import { type OptionsInput } from '#lib/utils/options.js';
import { ErrorCode, hasErrorCode } from '#lib/errors.js';
import type { ValidateFunction } from '#lib/validate.js';
import { createContext, untrack } from 'svelte';
import { SvelteURL } from 'svelte/reactivity';
import { getCurrentUser } from '../auth.remote';
import { useCurrentUser } from '../utils.svelte';

type GuardOptions = {
  /** Who may see which pages; anyone, if left out. */
  validate: ValidateFunction | undefined;
};

/**
 * Who may see the page, for the signed-in user. Created by the guard's component, during its initialisation, inside
 * `hello.svelte`, which sets the user with `setCurrentUser()`: it runs effects. For what the guard renders, with
 * `useGuard()`.
 */
export class Guard extends OptionsModel<GuardOptions> {
  /** Who is signed in, from `useCurrentUser()`. */
  private readonly account = useCurrentUser();

  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  readonly user = $derived(this.account.current);

  /** Who it is signed in as, to tell when that changes. */
  private readonly signedIn = $derived(this.user ? `${this.user.id}:${this.user.role}` : undefined);

  /** What the guard shows: the page, or what it shows instead of it. */
  readonly resolution = $derived.by(() => {
    const { validate } = this.opts;
    if (!validate) {
      return 'allowed';
    }
    return validate({ url: page.url, user: this.user });
  });

  constructor(opts: OptionsInput<GuardOptions>) {
    super(opts);

    // Someone else signed in, or out, or their role changed: load the page again for them, so nothing loaded, or
    // rejected, for whoever was signed in before is still shown
    let previous: string | undefined | null = null;
    $effect(() => {
      const next = this.signedIn;
      if (previous !== null && previous !== next) {
        this.reload();
      }
      previous = next;
    });

    // The page was rejected for the user's role, which may not be the one known here: the server says when it changes,
    // but not to a browser that isn't connected then
    $effect(() => {
      if (page.status === 403 && hasErrorCode(page.error, ErrorCode.forbidden)) {
        untrack(() => {
          void getCurrentUser().refresh();
        });
      }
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
}

const [get, set] = createContext<Guard>();

/** The guard around the app: who may see the page. */
export const useGuard = () => {
  return get();
};

export const setGuard = (opts: OptionsInput<GuardOptions>) => {
  const guard = new Guard(opts);
  return set(guard);
};
