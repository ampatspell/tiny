<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../form/content/content.svelte';
  import Form from '../form/form.svelte';
  import Section from '../page/section.svelte';
  import Button from '../button/button.svelte';
  import Placeholder from '../placeholder.svelte';
  import Row from '../form/content/row.svelte';
  import Rejection from '../form/content/rejection.svelte';
  import FormLabel from '../form/content/label.svelte';
  import Icon from '../button/icon.svelte';
  import ButtonLabel from '../button/label.svelte';
  import TablerPhoto from '../icons/tabler--photo.svelte';
  import TablerSquareRoundedPlus from '../icons/tabler--square-rounded-plus.svelte';
  import type { ArrayFieldItem } from '../fields/fields/array.svelte.ts';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from './layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // The selected file's fields, or the form's own while none is, and below them what's for all of the files
  let {
    layout,
    general,
    selected,
  }: {
    layout: FilesGridLayout<T, R>;
    general?: Snippet;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();

  let onAdd = $derived(layout.onAdd);
  let onClear = $derived(layout.onClear);
  let onRestore = $derived(layout.onRestore);
  let hasItems = $derived(layout.items.length > 0);
  let hasExisting = $derived(layout.existing.length > 0);
  let field = $derived(layout.field);
  let item = $derived(layout.selected);
  let count = $derived(layout.selection.length);
  let selectionLabel = $derived(`${count} files selected`);
  let hasSelectedExisting = $derived(layout.selection.some((selected) => !selected.isDeleted));
  let deleteSelected = $derived(layout.deleteSelected);
  let restoreSelected = $derived(layout.restoreSelected);
</script>

<Section height="fill">
  {#if item}
    <Form size="fill">
      <Content>
        <Rejection model={item} />
        {@render selected?.({ item })}
        <Row>
          {#if item.isDeleted}
            <Button variant="light" label="Restore" onClick={() => item.restore()} />
          {:else}
            <Button variant="light" label="Delete" onClick={() => item.delete()} />
          {/if}
        </Row>
      </Content>
    </Form>
  {:else if count > 1}
    <Form size="fill">
      <Content>
        <Row>
          <FormLabel value={selectionLabel} />
        </Row>
        <Row>
          {#if hasSelectedExisting}
            <Button variant="light" label="Delete" onClick={deleteSelected} />
          {:else}
            <Button variant="light" label="Restore" onClick={restoreSelected} />
          {/if}
        </Row>
      </Content>
    </Form>
  {:else if general}
    {@render general()}
  {:else}
    <Placeholder icon={TablerPhoto} label="No selection" />
  {/if}
</Section>
<Section>
  <Form>
    <Content>
      <Rejection model={field} />
      <Row>
        {#if onAdd}
          <Button onClick={onAdd}>
            <Icon icon={TablerSquareRoundedPlus} />
            <ButtonLabel>Add files</ButtonLabel>
          </Button>
        {/if}
        {#if hasItems}
          {#if hasExisting}
            <Button variant="light" label="Delete all" onClick={onClear} />
          {:else}
            <Button variant="light" label="Restore" onClick={onRestore} />
          {/if}
        {/if}
      </Row>
    </Content>
  </Form>
</Section>
