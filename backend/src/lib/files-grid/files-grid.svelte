<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../form/content/content.svelte';
  import Form from '../form/form.svelte';
  import SplitView from './split-view.svelte';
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
</script>

<!-- A new item has no files yet: without the split view, whose sidebar a narrow screen hides -->
{#if hasField}
  <SplitView {layout} {aspectRatio} {general} {item} {selected} />
{:else if general}
  <Form size="fill">
    <Content>
      {@render general()}
    </Content>
  </Form>
{/if}
