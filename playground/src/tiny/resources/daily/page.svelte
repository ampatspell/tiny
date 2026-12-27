<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { DailyItemEditor } from './daily.svelte';

  let { editor }: { editor: DailyItemEditor } = $props();
  let record = $derived(editor.fields.record);
  let details = $derived([record.date, record.number]);
</script>

<Form size="wide">
  <Content>
    <Fields field={record.caption} />
    <Fields field={record.file} />
    <Fields fields={details} />
  </Content>
</Form>
