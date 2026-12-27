<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import PageSection from '../page/section.svelte';
  import Grid from '../grid/grid.svelte';
  import { images } from '../utils/utils.ts';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from './layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // The files themselves, beside the sidebar
  let {
    layout,
    aspectRatio,
    item,
  }: {
    layout: FilesGridLayout<T, R>;
    aspectRatio: AspectRatio;
    item: Snippet<[{ item: ArrayFieldItem<T, R>; isSelected: boolean }]>;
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

<PageSection title="Files" height="fill">
  <Grid bind:this={grid} {models} {aspectRatio} {selection} {onSelect} {accept} {onDrop} {onReorder}>
    {#snippet children({ model, isSelected })}
      {@render item({ item: model, isSelected })}
    {/snippet}
  </Grid>
</PageSection>
