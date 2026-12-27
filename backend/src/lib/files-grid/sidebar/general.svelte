<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../../form/content/content.svelte';
  import Rejection from '../../form/content/rejection.svelte';
  import Form from '../../form/form.svelte';
  import Button from '../../header/button.svelte';
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import TablerSquareRoundedCheck from '../../icons/tabler--square-rounded-check.svelte';
  import TablerSquareRoundedPlus from '../../icons/tabler--square-rounded-plus.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { FilesGridSidebar } from './model.svelte.ts';
  import Pin from './pin.svelte';
  import type { Snippet } from 'svelte';

  // No file is selected: the form's own fields, why the files as a whole couldn't be saved, and adding or selecting them
  let { model, layout, general }: { model: FilesGridSidebar; layout: FilesGridLayout<T, R>; general?: Snippet } =
    $props();

  let field = $derived(layout.field);
  let hasItems = $derived(layout.items.length > 0);
  let onAdd = $derived(layout.onAdd);
  let onSelectAll = $derived(layout.selectAll);
</script>

<Header>
  <Pin {model} />
  <Title label="Details" />
  {#snippet accessories()}
    {#if hasItems}
      <Button label="Select all" icon={TablerSquareRoundedCheck} onClick={onSelectAll} />
    {/if}
    <Button label="Add images" icon={TablerSquareRoundedPlus} onClick={onAdd} />
  {/snippet}
</Header>

<Form size="fill">
  <Content>
    <Rejection model={field} />
    {@render general?.()}
  </Content>
</Form>
