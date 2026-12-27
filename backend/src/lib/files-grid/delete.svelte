<script lang="ts">
  import Button from '../header/button.svelte';
  import TablerArrowBackUp from '../icons/tabler--arrow-back-up.svelte';
  import TablerTrashX from '../icons/tabler--trash-x.svelte';

  // Deletes what's selected once it's saved, or takes that back. The page's own "Delete" is beside it: this says what of
  let {
    count,
    isDeleted,
    onDelete,
    onRestore,
  }: {
    count: number;
    isDeleted: boolean;
    onDelete: () => void;
    onRestore: () => void;
  } = $props();

  let what = $derived(count === 1 ? 'image' : 'images');
</script>

{#if isDeleted}
  <Button label="Restore {what}" icon={TablerArrowBackUp} onClick={onRestore} />
{:else}
  <Button label="Delete {what}" icon={TablerTrashX} onClick={onDelete} />
{/if}
