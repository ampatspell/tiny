<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { MessageEditor } from './message.svelte';

  let { editor }: { editor: MessageEditor } = $props();
  let label = $derived(editor.fields.record.label);
  let textColor = $derived(editor.fields.record.textColor);
  let background = $derived(editor.fields.record.background);
</script>

<Form size="wide">
  <Content>
    <Fields field={label} />
    <Fields field={textColor} />
    <Fields field={background} />
  </Content>
</Form>
