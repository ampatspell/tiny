<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Grid from '../grid/grid.svelte';
  import { images } from '../utils/utils.ts';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions, FilesGridItem } from './layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // The files themselves, beside the sidebar
  let {
    layout,
    aspectRatio,
    item,
  }: {
    layout: FilesGridLayout<T, R>;
    aspectRatio: AspectRatio;
    item: Snippet<[FilesGridItem<T, R>]>;
  } = $props();

  let models = $derived(layout.items);
  let selection = $derived(layout.selection);
  let onSelect = $derived(layout.onSelect);
  let onDrop = $derived(layout.onFiles);
  let onReorder = $derived(layout.onReorder);
  let accept = $derived(images);

  let grid = $state<Grid<ArrayFieldItem<T, R>>>();

  const scrollTo = (model: ArrayFieldItem<T, R>) => {
    grid?.scrollTo(model);
  };

  export { scrollTo };
</script>

<Grid bind:this={grid} {models} {aspectRatio} {selection} {onSelect} {accept} {onDrop} {onReorder}>
  {#snippet children({ model, isSelected })}
    {const { record, isDeleted, hasError } = $derived(model)}
    {@render item({ item: model, record, isSelected, isDeleted, hasError })}
  {/snippet}
</Grid>
