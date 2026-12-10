<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { signOut } from '../utils.svelte';
  import { useGuard } from './model.svelte';

  let guard = useGuard();

  let isRenewing = $derived(guard.isRenewing);
  let isFailed = $derived(guard.isRenewalFailed);

  let icon = $derived(isFailed ? TablerCircleX : TablerBalloon);
  let label = $derived(
    isFailed ? "Sorry, your session couldn't be refreshed" : "Sorry, you don't have access to this page",
  );

  // Renewing the token refreshes who is signed in: their role may since have been changed to one that has access
  let onRefresh = async () => {
    await guard.renew();
  };

  let onSignOut = async () => {
    await signOut();
  };
</script>

<Placeholder {icon} {label}>
  <Button label="Refresh" variant="light" isBusy={isRenewing} onClick={onRefresh} />
  <Button label="Sign out" onClick={onSignOut} />
</Placeholder>
