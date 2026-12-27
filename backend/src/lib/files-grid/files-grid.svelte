<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../form/content/content.svelte';
  import Form from '../form/form.svelte';
  import SplitView from '../split-view.svelte';
  import Section from './section.svelte';
  import Sidebar from './sidebar/sidebar.svelte';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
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
    /** The aspect ratio of the grid's cells. @default '3x2' */
    aspectRatio?: AspectRatio;
    /** The form's other fields, shown beside the files while none is selected. */
    general?: Snippet;
    /** Renders a file in the grid, such as with `@ampatspell/tiny/grid/file.svelte`. */
    item: Snippet<[{ item: ArrayFieldItem<T, R>; isSelected: boolean }]>;
    /** The fields of a file, shown in place of `general` when it's the one selected. */
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let hasField = $derived(!!layout.field);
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

<!-- A new item has no files yet: without the split view, whose sidebar a narrow screen hides -->
{#if hasField}
  <SplitView bind:this={splitView} variant="reverse">
    {#snippet sidebar()}
      <Sidebar {layout} {general} {selected} />
    {/snippet}
    <Section bind:this={section} {layout} {aspectRatio} {item} />
  </SplitView>
{:else if general}
  <Form size="fill">
    <Content>
      {@render general()}
    </Content>
  </Form>
{/if}
