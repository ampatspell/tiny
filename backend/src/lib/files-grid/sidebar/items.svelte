<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Button from '../../header/button.svelte';
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import TablerSquareRoundedMinus from '../../icons/tabler--square-rounded-minus.svelte';
  import TablerPhoto from '../../icons/tabler--photo.svelte';
  import Placeholder from '../../placeholder.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { FilesGridSidebar } from './model.svelte.ts';
  import Delete from './delete.svelte';
  import Pin from './pin.svelte';

  // Several files are selected: how many, and what's done to all of them
  let { model, layout }: { model: FilesGridSidebar; layout: FilesGridLayout<T, R> } = $props();

  let selection = $derived(layout.selection);
  let label = $derived(`${selection.length} images selected`);
  let isDeleted = $derived(selection.every((item) => item.isDeleted));
  let onDelete = $derived(layout.deleteSelected);
  let onRestore = $derived(layout.restoreSelected);
  let onDeselect = $derived(layout.deselect);
</script>

<Header>
  <Pin {model} />
  <Title label="Images" />
  {#snippet accessories()}
    <Button label="Deselect" icon={TablerSquareRoundedMinus} onClick={onDeselect} />
    <Delete {isDeleted} {onDelete} {onRestore} />
  {/snippet}
</Header>

<Placeholder icon={TablerPhoto} {label} />
