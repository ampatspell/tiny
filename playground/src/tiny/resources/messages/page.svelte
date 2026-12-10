<script lang="ts">
  import Form from '@ampatspell/tiny-backend/form/form.svelte';
  import Content from '@ampatspell/tiny-backend/form/content/content.svelte';
  import Fields from '@ampatspell/tiny-backend/form/content/fields.svelte';
  import type { MessagesEdit } from './editor.svelte';

  let { editor }: { editor: MessagesEdit } = $props();
  let label = $derived(editor.fields.record.label);
  let background = $derived(editor.fields.record.background);
</script>

<Form size="wide">
  <Content>
    <Fields field={label} />
    <Fields field={background} />
  </Content>
</Form>
