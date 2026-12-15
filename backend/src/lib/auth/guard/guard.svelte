<script lang="ts">
  import { defaultValidate as _default, type ValidateFunction } from '../../validate';
  import { validate as _app } from 'virtual:tiny/config';
  import { getter } from '#lib/utils/options.svelte.js';
  import Tiny from '#lib/tiny.svelte';
  import type { Snippet } from 'svelte';
  import Denied from './denied.svelte';
  import { setGuard } from './model.svelte';
  import RoleChanged from './role-changed.svelte';
  import SignIn from './sign-in.svelte';

  let { children }: { children: Snippet } = $props();

  // Who may see which pages: the app's `validate` in `src/tiny/config.ts`, or the backend's for admins and the app's for anyone
  let validate = (_app ?? _default) as ValidateFunction;

  let guard = setGuard({
    validate: getter(() => validate),
  });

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
