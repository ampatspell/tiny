<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Button from '../header/button.svelte';
  import TablerSquareRoundedCheck from '../icons/tabler--square-rounded-check.svelte';
  import TablerSquareRoundedMinus from '../icons/tabler--square-rounded-minus.svelte';
  import TablerSquareRoundedPlus from '../icons/tabler--square-rounded-plus.svelte';
  import Delete from './delete.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from './layout.svelte.ts';

  // In the page's header: what's done to the selected files, or, while none is, adding or selecting them
  let { layout }: { layout: FilesGridLayout<T, R> } = $props();

  let selection = $derived(layout.selection);
  let hasItems = $derived(layout.items.length > 0);
  let isDeleted = $derived(selection.every((item) => item.isDeleted));
  let onAdd = $derived(layout.onAdd);
  let onSelectAll = $derived(layout.selectAll);
  let onDeselect = $derived(layout.deselect);
  let onDelete = $derived(layout.deleteSelected);
  let onRestore = $derived(layout.restoreSelected);
</script>

{#if selection.length > 0}
  <Button label="Deselect" icon={TablerSquareRoundedMinus} onClick={onDeselect} />
  <Delete count={selection.length} {isDeleted} {onDelete} {onRestore} />
{:else}
  {#if hasItems}
    <Button label="Select all" icon={TablerSquareRoundedCheck} onClick={onSelectAll} />
  {/if}
  <Button label="Add images" icon={TablerSquareRoundedPlus} onClick={onAdd} />
{/if}
