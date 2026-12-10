<script lang="ts">
  import { refreshAll } from '$app/navigation';
  import { page } from '$app/state';
  import { type Snippet } from 'svelte';
  import Tiny from '#lib/tiny.svelte';
  import { getCurrentUser } from '../auth.remote';
  import { isRoleChangedBody } from '../index';
  import { renewToken } from '../renewal';
  import Denied from './denied.svelte';
  import SignIn from './sign-in.svelte';
  import type { ValidateFunction, ValidateResolution } from './validate.svelte';

  let { children, validate }: { children: Snippet; validate?: ValidateFunction } = $props();

  let current = $derived(await getCurrentUser());
  let isRoleChanged = $derived(current.isRoleChanged);

  // The token was made with another role than the user's now: renew it, which refreshes `getCurrentUser`, before
  // rendering anything that would be rejected for it
  $effect(() => {
    if (isRoleChanged) {
      void renewToken();
    }
  });

  // A query rejected because the user's role changed while the page was open (`getCurrentUser` is as it was then):
  // renew the token, and load the page again with it. Commands renew theirs themselves (`withRenewal`).
  let isRoleChangedError = $derived(page.status === 401 && isRoleChangedBody(page.error));

  $effect(() => {
    if (!isRoleChangedError) {
      return;
    }
    void renewToken().then((renewed) => {
      if (renewed) {
        return refreshAll();
      }
    });
  });

  let resolution = $derived.by((): ValidateResolution | 'renewing' => {
    if (isRoleChanged) {
      return 'renewing';
    }
    if (!validate) {
      return 'allowed';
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
{/if}
