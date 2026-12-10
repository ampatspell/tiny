<script lang="ts">
  import { getter } from '#lib/utils/options.svelte.js';
  import Tiny from '#lib/tiny.svelte';
  import type { ValidateFunction } from '#lib/validate.js';
  import type { Snippet } from 'svelte';
  import { getCurrentUser } from '../auth.remote';
  import Denied from './denied.svelte';
  import { setGuard } from './model.svelte';
  import RoleChanged from './role-changed.svelte';
  import SignIn from './sign-in.svelte';

  let { children, validate }: { children: Snippet; validate?: ValidateFunction } = $props();

  let guard = setGuard({
    current: getter(() => current),
    validate: getter(() => validate),
  });

  let current = $derived(await getCurrentUser());

  let resolution = $derived(guard.resolution);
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
{:else if resolution === 'role-changed'}
  <Tiny>
    <RoleChanged />
  </Tiny>
{/if}
