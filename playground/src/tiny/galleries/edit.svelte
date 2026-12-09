<script lang="ts">
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';
  import Fields from '@tiny/admin/form/content/fields.svelte';
  import type { GalleryEdit } from './editor.svelte';

  let { editor }: { editor: GalleryEdit } = $props();
  let title = $derived(editor.fields.record.title);
  let permalink = $derived(editor.fields.record.permalink);
</script>

name
<Form>
  <Content>
    <Fields field={title} />
    <Fields field={permalink} />
  </Content>
</Form>
