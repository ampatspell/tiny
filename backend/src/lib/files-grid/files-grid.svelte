<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Form from '../form/form.svelte';
  import Content from '../form/content/content.svelte';
  import Section from '../page/section.svelte';
  import Grid from '../grid/grid.svelte';
  import SplitView from '../split-view.svelte';
  import Sidebar from './sidebar.svelte';
  import { images } from '../utils/utils.ts';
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
  let models = $derived(layout.items);
  let selection = $derived(layout.selection);
  let onSelect = $derived(layout.onSelect);
  let onDrop = $derived(layout.onFiles);
  let onReorder = $derived(layout.onReorder);
  let accept = $derived(images);

  let splitView = $state<SplitView>();
  let grid = $state<Grid<ArrayFieldItem<T, R>>>();

  // Only the selected file's errors are shown, or the form's: a save that fails for others would seem to do nothing
  $effect(() => {
    return layout.field?.context.onFailed((fields) => {
      const item = layout.showError(fields);
      if (item) {
        grid?.scrollTo(item);
      }
      // What isn't about a field is in the page's header
      if (fields.hasError) {
        splitView?.openSidebar();
      }
    });
  });
</script>

{#snippet form()}
  {#if general}
    <Form size="fill">
      <Content>
        {@render general()}
      </Content>
    </Form>
  {/if}
{/snippet}

<!-- A new item has no files yet: without the split view, whose sidebar a narrow screen hides -->
{#if hasField}
  <SplitView bind:this={splitView} variant="reverse">
    {#snippet sidebar()}
      <Sidebar {layout} general={general && form} {selected} />
    {/snippet}
    <Section title="Files" height="fill">
      <Grid bind:this={grid} {models} {aspectRatio} {selection} {onSelect} {accept} {onDrop} {onReorder}>
        {#snippet children({ model, isSelected })}
          {@render item({ item: model, isSelected })}
        {/snippet}
      </Grid>
    </Section>
  </SplitView>
{:else}
  {@render form()}
{/if}
