<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../../form/content/content.svelte';
  import Rejection from '../../form/content/rejection.svelte';
  import Form from '../../form/form.svelte';
  import Button from '../../header/button.svelte';
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import TablerSquareRoundedMinus from '../../icons/tabler--square-rounded-minus.svelte';
  import type { ArrayFieldItem } from '../../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { FilesGridSidebar } from './model.svelte.ts';
  import type { Snippet } from 'svelte';
  import Delete from './delete.svelte';
  import Pin from './pin.svelte';

  // One file is selected: its fields
  let {
    model,
    layout,
    item,
    selected,
  }: {
    model: FilesGridSidebar;
    layout: FilesGridLayout<T, R>;
    item: ArrayFieldItem<T, R>;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let onDeselect = $derived(layout.deselect);
</script>

<Header>
  <Pin {model} />
  <Title label="Image" />
  {#snippet accessories()}
    <Button label="Deselect" icon={TablerSquareRoundedMinus} onClick={onDeselect} />
    <Delete isDeleted={item.isDeleted} onDelete={() => item.delete()} onRestore={() => item.restore()} />
  {/snippet}
</Header>

<Form size="fill">
  <Content>
    <Rejection model={item} />
    {@render selected?.({ item })}
  </Content>
</Form>
