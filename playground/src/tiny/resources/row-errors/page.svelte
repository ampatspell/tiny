<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import Rejection from '@ampatspell/tiny/form/content/rejection.svelte';
  import Row from '@ampatspell/tiny/form/content/row.svelte';
  import type { RowErrorsEdit } from './row-errors.svelte';

  let { editor }: { editor: RowErrorsEdit } = $props();
  let links = $derived(editor.fields.record.links);
</script>

<Form>
  <Content>
    {#each links.items as item (item)}
      <Rejection model={item} />
      <Fields field={item.record.title} />
      <Row>
        {#if item.isDeleted}
          <Button variant="light" label="Restore" onClick={() => item.restore()} />
        {:else}
          <Button variant="light" label="Delete" onClick={() => item.delete()} />
        {/if}
      </Row>
    {/each}
    <Rejection model={links} />
    <Row>
      <Button label="Add link" onClick={editor.add} />
    </Row>
  </Content>
</Form>
