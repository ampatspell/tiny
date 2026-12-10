<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';
  import TablerUser from '#lib/icons/tabler--user.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { signOut } from '../utils.svelte';
  import { useGuard } from './model.svelte';

  let guard = useGuard();

  let isRenewing = $derived(guard.isRenewing);
  let isFailed = $derived(guard.isRenewalFailed);

  let icon = $derived(isFailed ? TablerCircleX : TablerUser);
  let label = $derived(isFailed ? "Sorry, your session couldn't be renewed" : 'Your role has changed');

  let onRefresh = async () => {
    await guard.renew();
  };

  let onSignOut = async () => {
    await signOut();
  };
</script>

<Placeholder {icon} {label}>
  <Button label="Refresh" isBusy={isRenewing} onClick={onRefresh} />
  <Button label="Sign out" variant="light" onClick={onSignOut} />
</Placeholder>
