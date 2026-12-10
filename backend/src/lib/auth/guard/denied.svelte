<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { signOut } from '../utils.svelte';

  let onSignOut = async () => {
    await signOut();
  };
</script>

<Placeholder icon={TablerBalloon} label="Sorry, you don't have access to this page">
  <Button label="Sign out" onClick={onSignOut} />
</Placeholder>
