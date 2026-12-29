<script lang="ts">
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';

  let account = useCurrentUser();
  let user = $derived(account.current);
</script>

<!-- The signed-in user's email and role, for a page's header: nothing if no one is signed in -->
{#if user}
  <div class="user">
    <div>{user.email}</div>
    <div class="role">{user.role}</div>
  </div>
{/if}

<style lang="scss">
  .user {
    font-size: var(--tiny-font-size-small);
    display: flex;
    flex-direction: row;
    gap: 8px;
    > .role {
      opacity: 0.5;
    }
  }
</style>
