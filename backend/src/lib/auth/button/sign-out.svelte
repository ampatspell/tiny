<script lang="ts">
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerPower from '#lib/icons/tabler--power.svelte';

  let account = useCurrentUser();
</script>

<Tooltip label="Sign out" placement="bottom-end">
  <Button label="Sign out" variant="light" isBusy={account.isBusy} onClick={account.signOut}>
    <Icon icon={TablerPower} />
  </Button>
</Tooltip>
