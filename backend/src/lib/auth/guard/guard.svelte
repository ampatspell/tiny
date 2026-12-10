<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { untrack, type Snippet } from 'svelte';
  import Tiny from '#lib/tiny.svelte';
  import { getCurrentUser } from '../auth.remote';
  import { isRoleChangedBody } from '../index';
  import { renewToken } from '../renewal';
  import Denied from './denied.svelte';
  import RenewalFailed from './renewal-failed.svelte';
  import Renewing from './renewing.svelte';
  import SignIn from './sign-in.svelte';
  import type { ValidateFunction, ValidateResolution } from '#lib/validate.js';

  let { children, validate }: { children: Snippet; validate?: ValidateFunction } = $props();

  /**
   * Loads the page again, from scratch: a navigation to it, which replaces an error it shows, unlike `refreshAll()`.
   * Untracked: for effects.
   */
  const reload = () => {
    untrack(() => {
      // The current page's own URL, already resolved
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(page.url.href, { replace: true, reset: false, refreshAll: true });
    });
  };

  let current = $derived(await getCurrentUser());
  let isRoleChanged = $derived(current.isRoleChanged);

  // Whether renewing the token rejected (network, server): shown, with a retry, instead of waiting on it for good
  let isRenewalFailed = $state(false);

  // The token was made with another role than the user's now: renew it, which refreshes `getCurrentUser`, before
  // rendering anything that would be rejected for it. Again when retried.
  $effect(() => {
    if (!isRoleChanged || isRenewalFailed) {
      return;
    }
    // Untracked: calling a command reads and changes its own state, which would run this again, renewing in a loop
    untrack(() => {
      renewToken().catch(() => {
        isRenewalFailed = true;
      });
    });
  });

  const onRetryRenewal = () => {
    isRenewalFailed = false;
  };

  // A query rejected because the user's role changed while the page was open (`getCurrentUser` is as it was then):
  // renew the token, and load the page again with it. Commands renew theirs themselves (`withRenewal`).
  let isRoleChangedError = $derived(page.status === 401 && isRoleChangedBody(page.error));

  $effect(() => {
    if (!isRoleChangedError) {
      return;
    }
    // Untracked, as above
    untrack(() => {
      void renewToken().then((renewed) => {
        if (renewed) {
          reload();
        }
      });
    });
  });

  // Someone else signed in, or out, or their role changed (here, in another tab, or by renewing): load the page again
  // for them, so nothing loaded, or rejected, for whoever was signed in before is still shown
  let signedIn = $derived(current.user ? `${current.user.id}:${current.user.role}` : undefined);
  let previous: string | undefined | null = null;

  $effect(() => {
    const next = signedIn;
    if (previous !== null && previous !== next) {
      reload();
    }
    previous = next;
  });

  let resolution = $derived.by((): ValidateResolution | 'renewing' | 'renewal-failed' => {
    if (!validate) {
      return 'allowed';
    }
    if (isRoleChanged) {
      // A page anyone may see doesn't wait for the token: nothing on it is for the user's role
      if (validate({ url: page.url, user: undefined }) === 'allowed') {
        return 'allowed';
      }
      return isRenewalFailed ? 'renewal-failed' : 'renewing';
    }
    return validate({ url: page.url, user: current.user });
  });
</script>

{#if resolution === 'allowed'}
  {@render children()}
{:else if resolution === 'sign-in'}
  <Tiny>
    <SignIn />
  </Tiny>
{:else if resolution === 'denied'}
  <Tiny>
    <Denied />
  </Tiny>
{:else if resolution === 'renewing'}
  <Tiny>
    <Renewing />
  </Tiny>
{:else if resolution === 'renewal-failed'}
  <Tiny>
    <RenewalFailed onRetry={onRetryRenewal} />
  </Tiny>
{/if}
