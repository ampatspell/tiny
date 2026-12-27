<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import { usePreview } from '../preview/model.svelte.ts';
  import { useSidebar } from '../sidebar/context.svelte.ts';
  import SplitView from '../split-view.svelte';
  import { getter } from '../utils/options.ts';
  import Accessories from './accessories/accessories.svelte';
  import Section from './section.svelte';
  import Sidebar from './sidebar/sidebar.svelte';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import { valueFrom, type MaybeValueField } from '../fields/fields/value.svelte.ts';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from './layout.svelte.ts';
  import type { Snippet } from 'svelte';

  let {
    layout,
    aspectRatio = '3x2',
    general,
    item,
    selected,
  }: {
    /** The files, from the editor's array field. */
    layout: FilesGridLayout<T, R>;
    /** The aspect ratio of the grid's cells, or the field that it's edited in, to follow. @default '3x2' */
    aspectRatio?: MaybeValueField<AspectRatio>;
    /** The form's other fields, shown beside the files while none is selected. */
    general?: Snippet;
    /** Renders a file in the grid, such as with `@ampatspell/tiny/grid/file.svelte`. */
    item: Snippet<[{ item: ArrayFieldItem<T, R>; isSelected: boolean }]>;
    /** The fields of a file, shown in place of `general` when it's the one selected. */
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let preview = usePreview();
  let model = useSidebar({
    name: 'files-grid',
    side: 'right',
    // The preview leaves little room for both
    isCompact: getter(() => preview.sidebar.isOpen),
    isCollapsible: true,
    accessories,
  });

  let section = $state<Section<T, R>>();

  // Only the selected file's errors are shown, or the form's: a save that fails for others would seem to do nothing
  $effect(() => {
    return layout.field.context.onFailed((fields) => {
      if (layout.showError(fields)) {
        const { selected } = layout;
        if (selected) {
          section?.scrollTo(selected);
        }
        model.open();
      }
    });
  });
</script>

{#snippet accessories()}
  <Accessories {layout} />
{/snippet}

<SplitView {model}>
  {#snippet sidebar()}
    <Sidebar {layout} {general} {selected} />
  {/snippet}
  <Section bind:this={section} {layout} aspectRatio={valueFrom(aspectRatio)} {item} />
</SplitView>
