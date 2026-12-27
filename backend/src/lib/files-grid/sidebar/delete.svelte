<script lang="ts">
  import Button from '../../header/button.svelte';
  import TablerArrowBackUp from '../../icons/tabler--arrow-back-up.svelte';
  import TablerTrashX from '../../icons/tabler--trash-x.svelte';

  // Deletes what's selected once it's saved, or takes that back
  let {
    isDeleted,
    onDelete,
    onRestore,
  }: {
    isDeleted: boolean;
    onDelete: () => void;
    onRestore: () => void;
  } = $props();
</script>

{#if isDeleted}
  <Button label="Restore" icon={TablerArrowBackUp} onClick={onRestore} />
{:else}
  <Button label="Delete" icon={TablerTrashX} onClick={onDelete} />
{/if}
