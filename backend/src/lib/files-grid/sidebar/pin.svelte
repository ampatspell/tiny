<script lang="ts">
  import Button from '../../header/button.svelte';
  import TablerPin from '../../icons/tabler--pin.svelte';
  import TablerPinned from '../../icons/tabler--pinned.svelte';
  import type { FilesGridSidebar } from './model.svelte.ts';

  // Keeps the sidebar beside the files, or gives them all the room. Without room for both there's nothing to choose.
  // The icon is what it is now, as a pin that's in or out, and the label what pressing it does
  let { model }: { model: FilesGridSidebar } = $props();

  let hasRoom = $derived(model.hasRoom);
  let isPinned = $derived(model.isPinned);
  let onClick = $derived(model.toggle);
</script>

{#if hasRoom}
  {#if isPinned}
    <Button label="Unpin sidebar" icon={TablerPinned} {onClick} />
  {:else}
    <Button label="Pin sidebar" icon={TablerPin} {onClick} />
  {/if}
{/if}
