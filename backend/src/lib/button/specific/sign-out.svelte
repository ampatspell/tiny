<script lang="ts">
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerPower from '#lib/icons/tabler--power.svelte';

  let account = useCurrentUser();
  let label = 'Sign out';
</script>

<Tooltip {label} placement="bottom-end">
  <Button variant="light" isBusy={account.isBusy} onClick={account.signOut} {label}>
    <Icon icon={TablerPower} />
  </Button>
</Tooltip>
