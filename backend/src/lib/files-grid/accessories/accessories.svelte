<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import { pluralize } from '../../utils/string';
  import Add from './add.svelte';
  import Delete from './delete.svelte';
  import Deselect from './deselect.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import SelectAll from './select-all.svelte';

  // In the page's header: what's done to the selected files, or, while none is, adding or selecting them
  let { layout }: { layout: FilesGridLayout<T, R> } = $props();

  let selection = $derived(layout.selection);
  let count = $derived(selection.length);
  let what = $derived(pluralize(count, 'image', `${count} images`));
  let hasItems = $derived(layout.items.length > 0);
  let isDeleted = $derived(selection.every((item) => item.isDeleted));
  let onAdd = $derived(layout.onAdd);
  let onSelectAll = $derived(layout.selectAll);
  let onDeselect = $derived(layout.deselect);
  let onDelete = $derived(layout.deleteSelected);
  let onRestore = $derived(layout.restoreSelected);
</script>

{#if count > 0}
  <Deselect {what} {onDeselect} />
  <Delete {what} {isDeleted} {onDelete} {onRestore} />
{:else}
  {#if hasItems}
    <SelectAll {onSelectAll} />
  {/if}
  <Add {onAdd} />
{/if}
