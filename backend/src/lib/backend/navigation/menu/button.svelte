<script lang="ts">
  import Button from '#lib/header/button.svelte';
  import TablerMenu2 from '#lib/icons/tabler--menu-2.svelte';
  import { compact } from '#lib/media-queries.js';
  import { useMenu } from './context.svelte.ts';

  // First in the header at the left of the screen, on a narrow one, where the navigation bar isn't
  let menu = useMenu();
</script>

{#if menu && compact.current}
  <Button label="Open menu" icon={TablerMenu2} onClick={menu.open} />
{/if}
