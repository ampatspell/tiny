<script lang="ts">
  import SignOut from '#lib/auth/button/sign-out.svelte';
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import TablerLayoutDashboard from '#lib/icons/tabler--layout-dashboard.svelte';
  import Page from '#lib/page/page.svelte';
  import Placeholder from '#lib/placeholder.svelte';

  let user = useCurrentUser();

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
    <SignOut />
  {/snippet}
  <Placeholder icon={TablerLayoutDashboard} label="Dashboard" />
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
