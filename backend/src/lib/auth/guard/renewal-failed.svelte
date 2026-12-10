<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { signOut } from '../utils.svelte';
  import { useGuard } from './model.svelte';

  let guard = useGuard();

  let onRetry = () => {
    guard.retryRenewal();
  };

  let onSignOut = async () => {
    await signOut();
  };
</script>

<Placeholder icon={TablerCircleX} label="Sorry, your session couldn't be renewed">
  <Button label="Try again" onClick={onRetry} />
  <Button label="Sign out" variant="light" onClick={onSignOut} />
</Placeholder>
