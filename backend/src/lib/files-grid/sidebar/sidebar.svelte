<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import General from './general.svelte';
  import Item from './item.svelte';
  import Items from './items.svelte';
  import type { ArrayFieldItem } from '../../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // The selected file's fields, or the form's own while none is
  let {
    layout,
    general,
    selected,
  }: {
    layout: FilesGridLayout<T, R>;
    general?: Snippet;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let item = $derived(layout.selected);
  let hasSelection = $derived(layout.selection.length > 0);
</script>

{#if item}
  <Item {layout} {item} {selected} />
{:else if hasSelection}
  <Items {layout} />
{:else}
  <General {layout} {general} />
{/if}
