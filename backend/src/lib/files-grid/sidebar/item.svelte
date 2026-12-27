<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Button from '../../button/button.svelte';
  import Content from '../../form/content/content.svelte';
  import Rejection from '../../form/content/rejection.svelte';
  import Row from '../../form/content/row.svelte';
  import Form from '../../form/form.svelte';
  import type { ArrayFieldItem } from '../../fields/fields/array.svelte.ts';
  import type { FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // One file is selected: its fields
  let {
    item,
    selected,
  }: {
    item: ArrayFieldItem<T, R>;
    selected?: Snippet<[{ item: ArrayFieldItem<T, R> }]>;
  } = $props();
</script>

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
