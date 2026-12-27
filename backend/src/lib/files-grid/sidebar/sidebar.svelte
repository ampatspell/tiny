<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import General from './general.svelte';
  import Item from './item.svelte';
  import Items from './items.svelte';
  import type { ArrayFieldItem } from '../../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { FilesGridSidebar } from './model.svelte.ts';
  import type { Snippet } from 'svelte';

  // The selected file's fields, or the form's own while none is
  let {
    model,
    layout,
    general,
    selected,
  }: {
    model: FilesGridSidebar;
    layout: FilesGridLayout<T, R>;
    general?: Snippet;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let item = $derived(layout.selected);
  let hasSelection = $derived(layout.selection.length > 0);
</script>

{#if item}
  <Item {model} {layout} {item} {selected} />
{:else if hasSelection}
  <Items {model} {layout} />
{:else}
  <General {model} {layout} {general} />
{/if}
