<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Button from '../../button/button.svelte';
  import Content from '../../form/content/content.svelte';
  import Label from '../../form/content/label.svelte';
  import Row from '../../form/content/row.svelte';
  import Form from '../../form/form.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';

  // Several files are selected: how many, and what's done to all of them
  let { layout }: { layout: FilesGridLayout<T, R> } = $props();

  let selection = $derived(layout.selection);
  let label = $derived(`${selection.length} files selected`);
  let hasExisting = $derived(selection.some((item) => !item.isDeleted));
  let onDelete = $derived(layout.deleteSelected);
  let onRestore = $derived(layout.restoreSelected);
</script>

<Form size="fill">
  <Content>
    <Row>
      <Label value={label} />
    </Row>
    <Row>
      {#if hasExisting}
        <Button variant="light" label="Delete" onClick={onDelete} />
      {:else}
        <Button variant="light" label="Restore" onClick={onRestore} />
      {/if}
    </Row>
  </Content>
</Form>
