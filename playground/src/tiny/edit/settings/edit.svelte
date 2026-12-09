<script lang="ts">
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';
  import Fields from '@tiny/admin/form/content/fields.svelte';
  import type { SettingsEdit } from './editor.svelte';

  let { editor }: { editor: SettingsEdit } = $props();
</script>

<Form>
  <Content>
    <Fields field={editor.fields.record.title} />
  </Content>
</Form>
