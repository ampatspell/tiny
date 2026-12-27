<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import { usePreview } from '../preview/model.svelte.ts';
  import SplitView from '../split-view.svelte';
  import Section from './section.svelte';
  import Sidebar from './sidebar/sidebar.svelte';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from './layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // The files, and the sidebar beside them
  let {
    layout,
    aspectRatio,
    general,
    item,
    selected,
  }: {
    layout: FilesGridLayout<T, R>;
    aspectRatio: AspectRatio;
    general?: Snippet;
    item: Snippet<[{ item: ArrayFieldItem<T, R>; isSelected: boolean }]>;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  // The preview leaves little room for both
  let preview = usePreview();
  let isCompact = $derived(preview.isOpen);

  let splitView = $state<SplitView>();
  let section = $state<Section<T, R>>();

  // Only the selected file's errors are shown, or the form's: a save that fails for others would seem to do nothing
  $effect(() => {
    return layout.field?.context.onFailed((fields) => {
      if (layout.showError(fields)) {
        const { selected } = layout;
        if (selected) {
          section?.scrollTo(selected);
        }
        splitView?.openSidebar();
      }
    });
  });
</script>

<SplitView bind:this={splitView} variant="reverse" {isCompact}>
  {#snippet sidebar()}
    <Sidebar {layout} {general} {selected} />
  {/snippet}
  <Section bind:this={section} {layout} {aspectRatio} {item} />
</SplitView>
