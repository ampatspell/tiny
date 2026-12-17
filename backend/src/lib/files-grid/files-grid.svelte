<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Form from '../form/form.svelte';
  import Content from '../form/content/content.svelte';
  import Section from '../page/section.svelte';
  import Grid from '../grid/grid.svelte';
  import SplitView from '../split-view.svelte';
  import Selection from './selection.svelte';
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
    layout: FilesGridLayout<T, R>;
    aspectRatio?: AspectRatio;
    general?: Snippet;
    item: Snippet<[{ item: ArrayFieldItem<T, R>; isSelected: boolean }]>;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let hasField = $derived(!!layout.field);
  let models = $derived(layout.items);
  let selection = $derived(layout.selection);
  let onSelect = $derived(layout.onSelect);
  let onDrop = $derived(layout.onFiles);
  let onReorder = $derived(layout.onReorder);
  let accept = $derived(images);
</script>

{#snippet form()}
  {#if general}
    <Section>
      <Form size="fill">
        <Content>
          {@render general()}
        </Content>
      </Form>
    </Section>
  {/if}
{/snippet}

<!-- A new item has no files yet: without the split view, whose sidebar a narrow screen hides -->
{#if hasField}
  <SplitView variant="wide">
    {#snippet sidebar()}
      {@render form()}
      <Selection {layout} {selected} />
    {/snippet}
    <Section title="Files" height="fill">
      <Grid {models} {aspectRatio} {selection} {onSelect} {accept} {onDrop} {onReorder}>
        {#snippet children({ model, isSelected })}
          {@render item({ item: model, isSelected })}
        {/snippet}
      </Grid>
    </Section>
  </SplitView>
{:else}
  {@render form()}
{/if}
