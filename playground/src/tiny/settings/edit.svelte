<script lang="ts">
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';
  import Fields from '@tiny/admin/form/content/fields.svelte';
  import type { SettingsEdit } from './editor.svelte';

  let { editor }: { editor: SettingsEdit } = $props();
  let field = $derived(editor.fields.record.title);
</script>

<Form>
  <Content>
    <Fields {field} />
  </Content>
</Form>
