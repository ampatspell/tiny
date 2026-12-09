<script lang="ts">
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';
  import Fields from '@tiny/admin/form/content/fields.svelte';
  import type { MessagesEdit } from './editor.svelte';

  let { editor }: { editor: MessagesEdit } = $props();
</script>

<Form>
  <Content>
    <Fields field={editor.fields.record.message} />
  </Content>
</Form>
