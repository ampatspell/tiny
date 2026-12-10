<script lang="ts" generics="T extends FilesGridEntry, R extends Data">
  import Form from '../form/form.svelte';
  import Content from '../form/content/content.svelte';
  import Section from '../page/section.svelte';
  import Grid from '../grid/grid.svelte';
  import SplitView from '../split-view.svelte';
  import Selection from './selection.svelte';
  import { images } from '../utils/utils.ts';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import type { Data } from '../fields/models/types.svelte.ts';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry } from './layout.svelte.ts';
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
  let selectedItem = $derived(layout.selected);
  let onSelect = $derived(layout.onSelect);
  let onDrop = $derived(layout.onFiles);
  let accept = $derived(images);

  // TODO(dnd spike): replace with layout.onMove
  let onMove = (from: number, to: number) => {
    console.log('grid move', { from, to });
  };
</script>

<SplitView variant="wide">
  {#snippet sidebar()}
    {#if general}
      <Section>
        <Form size="fill">
          <Content>
            {@render general()}
          </Content>
        </Form>
      </Section>
    {/if}
    {#if hasField}
      <Selection {layout} {selected} />
    {/if}
  {/snippet}
  {#if hasField}
    <Section title="Files" height="fill">
      <Grid {models} {aspectRatio} selected={selectedItem} {onSelect} {accept} {onDrop} {onMove}>
        {#snippet children({ model, isSelected })}
          {@render item({ item: model, isSelected })}
        {/snippet}
      </Grid>
    </Section>
  {/if}
</SplitView>
