<script lang="ts">
  import SignOut from '#lib/auth/button/sign-out.svelte';
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import { getColorScheme } from '#lib/color-scheme.svelte.js';
  import ColorScheme from './color-scheme.svelte';
  import Page from '#lib/page/page.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  let user = useCurrentUser();
  let scheme = getColorScheme();

  let label = $derived.by(() => {
    let current = user.current;
    if (current) {
      let email = current.email;
      let role = current.role;
      return {
        email,
        role,
      };
    }
  });
</script>

<Page label="Dashboard">
  {#snippet accessories()}
    {#if label}
      <div class="label">
        <div class="strong">{label.email}</div>
        <div class="faded">{label.role}</div>
      </div>
    {/if}
    {#if scheme.isSwitchable}
      <ColorScheme />
    {/if}
    <SignOut />
  {/snippet}
  {@render children()}
</Page>

<style lang="scss">
  .label {
    font-size: var(--tiny-font-size-small);
    padding: 0 5px 0 0;
    display: flex;
    flex-direction: row;
    gap: 8px;
    > .faded {
      opacity: 0.5;
    }
  }
</style>
