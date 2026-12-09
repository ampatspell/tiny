<script lang="ts">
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

  let field = {
    items: [],
    existing: [],
  };

  let onAdd = () => {};
  let onClear = () => {};
  let onRestore = () => {};
</script>

<Section height="fill">
  <Placeholder icon={TablerPhoto} label="No selection" />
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
        {#if field.items.length}
          {#if field.existing.length}
            <Button variant="light" label="Delete all" onClick={onClear} />
          {:else}
            <Button variant="light" label="Restore" onClick={onRestore} />
          {/if}
        {/if}
      </Row>
    </Content>
  </Form>
</Section>
