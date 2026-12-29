<script lang="ts">
  import SignOut from '#lib/button/specific/sign-out.svelte';
  import Theme from '#lib/button/specific/theme.svelte';
  import Spacer from '#lib/page/accessories/spacer.svelte';
  import User from '#lib/page/accessories/user.svelte';
  import Page from '#lib/page/page.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Page label="Dashboard">
  {#snippet accessories()}
    <User />
    <Spacer />
    <Theme />
    <SignOut />
  {/snippet}
  {@render children()}
</Page>
