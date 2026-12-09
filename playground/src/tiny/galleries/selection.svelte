<script lang="ts" generics="T extends FilesGridEntry, R extends Data">
  import Content from '@tiny/admin/form/content/content.svelte';
  import Form from '@tiny/admin/form/form.svelte';
  import Section from '@tiny/admin/page/section.svelte';
  import Button from '@tiny/admin/button/button.svelte';
  import Placeholder from '@tiny/admin/placeholder.svelte';
  import Row from '@tiny/admin/form/content/row.svelte';
  import Icon from '@tiny/admin/button/icon.svelte';
  import Label from '@tiny/admin/button/label.svelte';
  import TablerPhoto from '@tiny/admin/icons/tabler--photo.svelte';
  import TablerSquareRoundedPlus from '@tiny/admin/icons/tabler--square-rounded-plus.svelte';
  import type { Data } from '@tiny/admin/fields/models/types.svelte';
  import type { FilesGrid, FilesGridEntry } from './files-grid.svelte';

  let { grid }: { grid: FilesGrid<T, R> } = $props();

  let onAdd = $derived(grid.onAdd);
  let onClear = $derived(grid.onClear);
  let onRestore = $derived(grid.onRestore);
  let hasItems = $derived(grid.items.length > 0);
  let hasExisting = $derived(grid.existing.length > 0);
  let hasSelection = $derived(!!grid.selected);
</script>

<Section height="fill">
  {#if !hasSelection}
    <Placeholder icon={TablerPhoto} label="No selection" />
  {:else}
    <!-- render snippet -->
  {/if}
</Section>
<Section>
  <Form>
    <Content>
      <Row>
        {#if onAdd}
          <Button onClick={onAdd}>
            <Icon icon={TablerSquareRoundedPlus} />
            <Label>Add files</Label>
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
