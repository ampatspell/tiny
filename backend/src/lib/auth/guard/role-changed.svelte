<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';
  import TablerUser from '#lib/icons/tabler--user.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { untrack } from 'svelte';
  import { signOut } from '../utils.svelte';
  import { useGuard } from './model.svelte';

  let guard = useGuard();

  let isFailed = $derived(guard.isRenewalFailed);

  let icon = $derived(isFailed ? TablerCircleX : TablerUser);
  let label = $derived(isFailed ? "Sorry, your session couldn't be renewed" : 'Your role has changed');

  // Renews the token once, when shown: if it fails, only signing out is left
  $effect(() => {
    untrack(() => {
      void guard.renew();
    });
  });

  let onSignOut = async () => {
    await signOut();
  };
</script>

<Placeholder {icon} {label}>
  <Button label="Sign out" onClick={onSignOut} />
</Placeholder>
